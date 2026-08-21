DROP POLICY IF EXISTS "produtos leitura" ON public.produtos;
CREATE POLICY "produtos leitura" ON public.produtos FOR SELECT TO authenticated
USING (can_access_org(organization_id) AND org_tem_recurso('estoque', organization_id));

DROP POLICY IF EXISTS "movimentacoes leitura" ON public.estoque_movimentacoes;
CREATE POLICY "movimentacoes leitura" ON public.estoque_movimentacoes FOR SELECT TO authenticated
USING (can_access_org(organization_id) AND org_tem_recurso('estoque', organization_id));

DROP POLICY IF EXISTS "funcionarios leitura" ON public.funcionarios;
CREATE POLICY "funcionarios leitura" ON public.funcionarios FOR SELECT TO authenticated
USING (can_access_org(organization_id) AND org_tem_recurso('equipe', organization_id));

DROP POLICY IF EXISTS "anexos leitura" ON public.os_anexos;
CREATE POLICY "anexos leitura" ON public.os_anexos FOR SELECT TO authenticated
USING (can_access_org(organization_id) AND org_tem_recurso('anexos_os', organization_id));

DROP POLICY IF EXISTS "despesas leitura" ON public.despesas;
CREATE POLICY "despesas leitura" ON public.despesas FOR SELECT TO authenticated
USING (can_access_org(organization_id) AND org_tem_recurso('financeiro_avancado', organization_id));