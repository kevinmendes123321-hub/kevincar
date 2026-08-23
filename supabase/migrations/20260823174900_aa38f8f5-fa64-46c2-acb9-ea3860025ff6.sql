-- ITEM 1: organization_members UPDATE sem escalonamento de privilégio
DROP POLICY IF EXISTS "gestor atualiza membros da oficina" ON public.organization_members;
CREATE POLICY "gestor atualiza membros da oficina"
ON public.organization_members
FOR UPDATE
TO authenticated
USING (
  can_access_org(organization_id)
  AND has_permission('funcionarios.gerenciar')
  AND (role <> 'owner'::org_member_role OR (user_id = auth.uid() AND current_org_role() = 'owner'::org_member_role))
)
WITH CHECK (
  can_access_org(organization_id)
  AND has_permission('funcionarios.gerenciar')
  AND (role <> 'owner'::org_member_role OR (user_id = auth.uid() AND current_org_role() = 'owner'::org_member_role))
);

-- ITEM 2: UPDATE de organizations exige permissão administrativa
DROP POLICY IF EXISTS "oficina atualiza propria org" ON public.organizations;
CREATE POLICY "oficina atualiza propria org"
ON public.organizations
FOR UPDATE
TO authenticated
USING (can_access_org(id) AND has_permission('configuracoes.editar'))
WITH CHECK (can_access_org(id) AND has_permission('configuracoes.editar'));

-- ITEM 3: índices de chaves estrangeiras faltantes
CREATE INDEX IF NOT EXISTS organization_members_org_idx ON public.organization_members (organization_id);
CREATE INDEX IF NOT EXISTS lancamento_itens_org_idx ON public.lancamento_itens (organization_id);
CREATE INDEX IF NOT EXISTS lancamento_itens_servico_idx ON public.lancamento_itens (servico_id);
CREATE INDEX IF NOT EXISTS estoque_movimentacoes_org_idx ON public.estoque_movimentacoes (organization_id);
CREATE INDEX IF NOT EXISTS estoque_movimentacoes_item_idx ON public.estoque_movimentacoes (lancamento_item_id);
CREATE INDEX IF NOT EXISTS os_anexos_org_idx ON public.os_anexos (organization_id);
CREATE INDEX IF NOT EXISTS subscription_history_org_idx ON public.subscription_history (organization_id);
CREATE INDEX IF NOT EXISTS agendamentos_veiculo_idx ON public.agendamentos (veiculo_id);
CREATE INDEX IF NOT EXISTS agendamentos_servico_idx ON public.agendamentos (servico_id);
CREATE INDEX IF NOT EXISTS agendamentos_responsavel_idx ON public.agendamentos (responsavel_id);
CREATE INDEX IF NOT EXISTS agenda_bloqueios_responsavel_idx ON public.agenda_bloqueios (responsavel_id);
CREATE INDEX IF NOT EXISTS convites_acesso_funcionario_idx ON public.convites_acesso (funcionario_id);

-- ITEM 4: remover GRANT desnecessário para anon (webhook usa service role)
REVOKE ALL ON public.asaas_webhook_eventos FROM anon;
GRANT ALL ON public.asaas_webhook_eventos TO service_role;
GRANT SELECT ON public.asaas_webhook_eventos TO authenticated;