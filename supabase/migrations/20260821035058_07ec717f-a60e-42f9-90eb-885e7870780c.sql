CREATE TABLE public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  nome text NOT NULL,
  sku text,
  categoria text,
  quantidade numeric NOT NULL DEFAULT 0 CHECK (quantidade >= 0),
  estoque_minimo numeric NOT NULL DEFAULT 0 CHECK (estoque_minimo >= 0),
  preco_custo numeric NOT NULL DEFAULT 0 CHECK (preco_custo >= 0),
  preco_venda numeric NOT NULL DEFAULT 0 CHECK (preco_venda >= 0),
  observacao text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.produtos TO authenticated;
GRANT ALL ON public.produtos TO service_role;
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "acesso por oficina" ON public.produtos FOR ALL TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE TRIGGER produtos_set_org BEFORE INSERT ON public.produtos FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
CREATE TRIGGER produtos_updated_at BEFORE UPDATE ON public.produtos FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE UNIQUE INDEX produtos_org_sku_idx ON public.produtos (organization_id, lower(sku)) WHERE sku IS NOT NULL AND btrim(sku) <> '';
CREATE INDEX produtos_org_idx ON public.produtos (organization_id);

CREATE TABLE public.estoque_movimentacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  produto_id uuid NOT NULL REFERENCES public.produtos(id) ON DELETE RESTRICT,
  lancamento_id uuid REFERENCES public.lancamentos(id) ON DELETE SET NULL,
  lancamento_item_id uuid REFERENCES public.lancamento_itens(id) ON DELETE SET NULL,
  tipo text NOT NULL CHECK (tipo IN ('entrada','saida_os','ajuste','estorno')),
  quantidade numeric NOT NULL CHECK (quantidade > 0),
  motivo text,
  saldo_apos numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid
);
GRANT SELECT, INSERT ON public.estoque_movimentacoes TO authenticated;
GRANT ALL ON public.estoque_movimentacoes TO service_role;
ALTER TABLE public.estoque_movimentacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "acesso por oficina" ON public.estoque_movimentacoes FOR ALL TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE TRIGGER estoque_movimentacoes_set_org BEFORE INSERT ON public.estoque_movimentacoes FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
CREATE INDEX estoque_mov_produto_idx ON public.estoque_movimentacoes (produto_id, created_at DESC);
CREATE INDEX estoque_mov_os_idx ON public.estoque_movimentacoes (lancamento_id, produto_id);

ALTER TABLE public.lancamento_itens ADD COLUMN produto_id uuid REFERENCES public.produtos(id) ON DELETE RESTRICT;
CREATE INDEX lancamento_itens_produto_idx ON public.lancamento_itens (produto_id);

CREATE OR REPLACE FUNCTION public.validar_item_produto()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE org_produto uuid;
BEGIN
  IF NEW.produto_id IS NOT NULL THEN
    SELECT organization_id INTO org_produto FROM public.produtos WHERE id = NEW.produto_id;
    IF org_produto IS NULL OR org_produto <> NEW.organization_id THEN
      RAISE EXCEPTION 'Produto pertence a outra oficina';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lancamento_itens_validar_produto BEFORE INSERT OR UPDATE ON public.lancamento_itens
  FOR EACH ROW EXECUTE FUNCTION public.validar_item_produto();

CREATE OR REPLACE FUNCTION public.validar_movimentacao_estoque()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE org_produto uuid; org_lanc uuid;
BEGIN
  SELECT organization_id INTO org_produto FROM public.produtos WHERE id = NEW.produto_id;
  IF org_produto IS NULL OR org_produto <> NEW.organization_id THEN
    RAISE EXCEPTION 'Produto pertence a outra oficina';
  END IF;
  IF NEW.lancamento_id IS NOT NULL THEN
    SELECT organization_id INTO org_lanc FROM public.lancamentos WHERE id = NEW.lancamento_id;
    IF org_lanc IS NULL OR org_lanc <> NEW.organization_id THEN
      RAISE EXCEPTION 'Ordem de servico pertence a outra oficina';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER estoque_movimentacoes_validar BEFORE INSERT OR UPDATE ON public.estoque_movimentacoes
  FOR EACH ROW EXECUTE FUNCTION public.validar_movimentacao_estoque();

CREATE OR REPLACE FUNCTION public.movimentar_estoque(_produto_id uuid, _tipo text, _quantidade numeric, _motivo text DEFAULT NULL)
RETURNS numeric LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _org uuid; _saldo numeric; _nome text; _novo numeric;
BEGIN
  IF _tipo NOT IN ('entrada','ajuste') THEN
    RAISE EXCEPTION 'Tipo de movimentacao invalido';
  END IF;
  SELECT organization_id, quantidade, nome INTO _org, _saldo, _nome
    FROM public.produtos WHERE id = _produto_id FOR UPDATE;
  IF _org IS NULL THEN RAISE EXCEPTION 'Produto nao encontrado'; END IF;
  IF NOT public.can_access_org(_org) THEN RAISE EXCEPTION 'Sem permissao para este produto'; END IF;

  IF _tipo = 'entrada' THEN
    IF _quantidade <= 0 THEN RAISE EXCEPTION 'Quantidade deve ser maior que zero'; END IF;
    _novo := _saldo + _quantidade;
  ELSE
    IF _quantidade < 0 THEN RAISE EXCEPTION 'Quantidade nao pode ser negativa'; END IF;
    _novo := _quantidade;
    IF _novo = _saldo THEN RETURN _saldo; END IF;
  END IF;

  UPDATE public.produtos SET quantidade = _novo WHERE id = _produto_id;
  INSERT INTO public.estoque_movimentacoes (organization_id, produto_id, tipo, quantidade, motivo, saldo_apos, created_by)
  VALUES (_org, _produto_id, _tipo, CASE WHEN _tipo = 'entrada' THEN _quantidade ELSE abs(_novo - _saldo) END, _motivo, _novo, auth.uid());
  RETURN _novo;
END $$;
GRANT EXECUTE ON FUNCTION public.movimentar_estoque(uuid, text, numeric, text) TO authenticated;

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
      SELECT produto_id, CASE WHEN _consome THEN sum(quantidade * COALESCE(NULLIF(quantidade,0)/NULLIF(quantidade,0),1)) ELSE 0 END AS qtd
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
GRANT EXECUTE ON FUNCTION public.reconciliar_estoque_os(uuid, boolean) TO authenticated;