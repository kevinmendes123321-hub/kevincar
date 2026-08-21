CREATE OR REPLACE VIEW public.os_operacional AS
SELECT l.id, l.organization_id, l.numero, l.data, l.descricao, l.status,
       l.aprovacao_status, l.aprovacao_em, l.aprovacao_motivo,
       l.cliente_id, l.veiculo_id, l.responsavel_id,
       l.veiculo, l.placa, l.servico, l.observacoes,
       l.usou_scanner, l.pago, l.link_ativo, l.token_publico,
       l.created_at, l.updated_at
FROM public.lancamentos l
WHERE public.can_access_org(l.organization_id) AND public.org_ativa(l.organization_id);

CREATE OR REPLACE VIEW public.os_itens_operacional AS
SELECT i.id, i.organization_id, i.lancamento_id, i.servico_id, i.produto_id,
       i.nome, i.tipo, i.quantidade, i.created_at
FROM public.lancamento_itens i
WHERE public.can_access_org(i.organization_id) AND public.org_ativa(i.organization_id);

GRANT SELECT ON public.os_operacional TO authenticated;
GRANT SELECT ON public.os_itens_operacional TO authenticated;
GRANT ALL ON public.os_operacional TO service_role;
GRANT ALL ON public.os_itens_operacional TO service_role;

DROP POLICY IF EXISTS "acesso por oficina" ON public.lancamentos;
CREATE POLICY "os leitura financeira" ON public.lancamentos FOR SELECT TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
         AND public.has_permission('financeiro.ver'));
CREATE POLICY "os criacao" ON public.lancamentos FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
              AND public.has_permission('os.criar'));
CREATE POLICY "os atualizacao" ON public.lancamentos FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
         AND public.has_permission('os.editar'))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
              AND public.has_permission('os.editar'));
CREATE POLICY "os remocao" ON public.lancamentos FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
         AND public.has_permission('os.editar'));

DROP POLICY IF EXISTS "acesso por oficina" ON public.lancamento_itens;
CREATE POLICY "itens leitura financeira" ON public.lancamento_itens FOR SELECT TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
         AND public.has_permission('financeiro.ver'));
CREATE POLICY "itens criacao" ON public.lancamento_itens FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
              AND public.has_permission('os.criar'));
CREATE POLICY "itens atualizacao" ON public.lancamento_itens FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
         AND public.has_permission('os.editar'))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
              AND public.has_permission('os.editar'));
CREATE POLICY "itens remocao" ON public.lancamento_itens FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id)
         AND public.has_permission('os.editar'));