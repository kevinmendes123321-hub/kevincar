-- 1) Revoga acesso anônimo nas tabelas internas
REVOKE ALL ON public.agenda_bloqueios FROM anon;
REVOKE ALL ON public.agenda_config FROM anon;
REVOKE ALL ON public.agendamentos FROM anon;
REVOKE ALL ON public.app_roles FROM anon;
REVOKE ALL ON public.assinatura_pagamentos FROM anon;
REVOKE ALL ON public.convites_acesso FROM anon;
REVOKE ALL ON public.despesas FROM anon;
REVOKE ALL ON public.estoque_movimentacoes FROM anon;
REVOKE ALL ON public.expediente FROM anon;
REVOKE ALL ON public.funcionarios FROM anon;
REVOKE ALL ON public.lancamento_itens FROM anon;
REVOKE ALL ON public.organization_members FROM anon;
REVOKE ALL ON public.organizations FROM anon;
REVOKE ALL ON public.os_anexos FROM anon;
REVOKE ALL ON public.produtos FROM anon;
REVOKE ALL ON public.role_permissions FROM anon;
REVOKE ALL ON public.servicos_catalogo FROM anon;
REVOKE ALL ON public.subscription_history FROM anon;
REVOKE ALL ON public.subscriptions FROM anon;

-- plan_features: leitura pública legítima (página de vendas)
REVOKE ALL ON public.plan_features FROM anon;
GRANT SELECT ON public.plan_features TO anon;

-- 2) Garante os grants necessários
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agenda_bloqueios TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agenda_config TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.agendamentos TO authenticated;
GRANT SELECT ON public.app_roles TO authenticated;
GRANT SELECT ON public.assinatura_pagamentos TO authenticated;
GRANT SELECT ON public.convites_acesso TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.despesas TO authenticated;
GRANT SELECT, INSERT ON public.estoque_movimentacoes TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expediente TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.funcionarios TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lancamento_itens TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.os_anexos TO authenticated;
GRANT SELECT ON public.plan_features TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.produtos TO authenticated;
GRANT SELECT ON public.role_permissions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicos_catalogo TO authenticated;
GRANT SELECT ON public.subscription_history TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated;

GRANT ALL ON public.agenda_bloqueios TO service_role;
GRANT ALL ON public.agenda_config TO service_role;
GRANT ALL ON public.agendamentos TO service_role;
GRANT ALL ON public.app_roles TO service_role;
GRANT ALL ON public.assinatura_pagamentos TO service_role;
GRANT ALL ON public.convites_acesso TO service_role;
GRANT ALL ON public.despesas TO service_role;
GRANT ALL ON public.estoque_movimentacoes TO service_role;
GRANT ALL ON public.expediente TO service_role;
GRANT ALL ON public.funcionarios TO service_role;
GRANT ALL ON public.lancamento_itens TO service_role;
GRANT ALL ON public.organization_members TO service_role;
GRANT ALL ON public.organizations TO service_role;
GRANT ALL ON public.os_anexos TO service_role;
GRANT ALL ON public.plan_features TO service_role;
GRANT ALL ON public.produtos TO service_role;
GRANT ALL ON public.role_permissions TO service_role;
GRANT ALL ON public.servicos_catalogo TO service_role;
GRANT ALL ON public.subscription_history TO service_role;
GRANT ALL ON public.subscriptions TO service_role;

-- 3) Policies {public} -> {authenticated}
DROP POLICY IF EXISTS "despesas escrita" ON public.despesas;
DROP POLICY IF EXISTS "despesas atualizacao" ON public.despesas;
DROP POLICY IF EXISTS "despesas remocao" ON public.despesas;
CREATE POLICY "despesas escrita" ON public.despesas FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "despesas atualizacao" ON public.despesas FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "despesas remocao" ON public.despesas FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id));

DROP POLICY IF EXISTS "produtos escrita" ON public.produtos;
DROP POLICY IF EXISTS "produtos atualizacao" ON public.produtos;
DROP POLICY IF EXISTS "produtos remocao" ON public.produtos;
CREATE POLICY "produtos escrita" ON public.produtos FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "produtos atualizacao" ON public.produtos FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "produtos remocao" ON public.produtos FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id));

DROP POLICY IF EXISTS "funcionarios escrita" ON public.funcionarios;
DROP POLICY IF EXISTS "funcionarios atualizacao" ON public.funcionarios;
DROP POLICY IF EXISTS "funcionarios remocao" ON public.funcionarios;
CREATE POLICY "funcionarios escrita" ON public.funcionarios FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "funcionarios atualizacao" ON public.funcionarios FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "funcionarios remocao" ON public.funcionarios FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id));

DROP POLICY IF EXISTS "anexos escrita" ON public.os_anexos;
DROP POLICY IF EXISTS "anexos atualizacao" ON public.os_anexos;
DROP POLICY IF EXISTS "anexos remocao" ON public.os_anexos;
CREATE POLICY "anexos escrita" ON public.os_anexos FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "anexos atualizacao" ON public.os_anexos FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "anexos remocao" ON public.os_anexos FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id));

DROP POLICY IF EXISTS "movimentacoes escrita" ON public.estoque_movimentacoes;
CREATE POLICY "movimentacoes escrita" ON public.estoque_movimentacoes FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id));