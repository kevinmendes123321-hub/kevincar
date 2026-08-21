CREATE OR REPLACE FUNCTION public.reconciliar_estoque_os(_lancamento_id uuid, _forcar_zero boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _org uuid; _status text; _consome boolean; r record; _saldo numeric; _nome text; _novo numeric;
BEGIN
  SELECT organization_id, status INTO _org, _status FROM public.lancamentos WHERE id = _lancamento_id;
  IF _org IS NULL THEN RAISE EXCEPTION 'Ordem de servico nao encontrada'; END IF;
  IF NOT public.can_access_org(_org) THEN RAISE EXCEPTION 'Sem permissao para esta ordem de servico'; END IF;

  _consome := (NOT _forcar_zero)
    AND _status IN ('aprovado','em_servico','aguardando_peca','finalizado','entregue','concluido');

  PERFORM 1 FROM public.produtos p
   WHERE p.id IN (
     SELECT produto_id FROM public.lancamento_itens WHERE lancamento_id = _lancamento_id AND produto_id IS NOT NULL
     UNION
     SELECT produto_id FROM public.estoque_movimentacoes WHERE lancamento_id = _lancamento_id
   )
   ORDER BY p.id
   FOR UPDATE;

  FOR r IN
    WITH alvo AS (
      SELECT produto_id, CASE WHEN _consome THEN sum(GREATEST(COALESCE(quantidade, 1), 0)) ELSE 0 END AS qtd
      FROM public.lancamento_itens
      WHERE lancamento_id = _lancamento_id AND produto_id IS NOT NULL AND tipo = 'peca'
      GROUP BY produto_id
    ), atual AS (
      SELECT produto_id,
             sum(CASE WHEN tipo = 'saida_os' THEN quantidade ELSE -quantidade END) AS qtd
      FROM public.estoque_movimentacoes
      WHERE lancamento_id = _lancamento_id AND tipo IN ('saida_os','estorno')
      GROUP BY produto_id
    )
    SELECT COALESCE(a.produto_id, b.produto_id) AS produto_id,
           COALESCE(a.qtd, 0) - COALESCE(b.qtd, 0) AS diff
    FROM alvo a FULL JOIN atual b ON a.produto_id = b.produto_id
  LOOP
    IF r.diff = 0 OR r.diff IS NULL THEN CONTINUE; END IF;

    SELECT quantidade, nome INTO _saldo, _nome FROM public.produtos WHERE id = r.produto_id;

    IF r.diff > 0 AND _saldo < r.diff THEN
      RAISE EXCEPTION 'Estoque insuficiente: % (disponivel %, necessario %)', _nome, _saldo, r.diff;
    END IF;

    _novo := _saldo - r.diff;
    UPDATE public.produtos SET quantidade = _novo WHERE id = r.produto_id;
    INSERT INTO public.estoque_movimentacoes (organization_id, produto_id, lancamento_id, tipo, quantidade, motivo, saldo_apos, created_by)
    VALUES (_org, r.produto_id, _lancamento_id,
            CASE WHEN r.diff > 0 THEN 'saida_os' ELSE 'estorno' END,
            abs(r.diff),
            CASE WHEN r.diff > 0 THEN 'Baixa por ordem de servico' ELSE 'Estorno de ordem de servico' END,
            _novo, auth.uid());
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION public.reconciliar_estoque_os(uuid, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.movimentar_estoque(uuid, text, numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reconciliar_estoque_os(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.movimentar_estoque(uuid, text, numeric, text) TO authenticated;
REVOKE ALL ON FUNCTION public.validar_item_produto() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validar_movimentacao_estoque() FROM PUBLIC, anon, authenticated;