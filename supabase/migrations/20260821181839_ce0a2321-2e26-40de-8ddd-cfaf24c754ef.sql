CREATE OR REPLACE FUNCTION public.org_ativa(_org uuid DEFAULT public.current_org_id())
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_super_admin()
      OR (_org IS NOT NULL AND public.plano_efetivo(_org) IS NOT NULL);
$$;

DROP POLICY IF EXISTS "acesso por oficina" ON public.clientes;
CREATE POLICY "acesso por oficina" ON public.clientes FOR ALL TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id));

DROP POLICY IF EXISTS "acesso por oficina" ON public.veiculos;
CREATE POLICY "acesso por oficina" ON public.veiculos FOR ALL TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id));

DROP POLICY IF EXISTS "acesso por oficina" ON public.servicos_catalogo;
CREATE POLICY "acesso por oficina" ON public.servicos_catalogo FOR ALL TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id));

DROP POLICY IF EXISTS "acesso por oficina" ON public.chamados_emergencia;
CREATE POLICY "acesso por oficina" ON public.chamados_emergencia FOR ALL TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id));

DROP POLICY IF EXISTS "acesso por oficina" ON public.lancamentos;
CREATE POLICY "acesso por oficina" ON public.lancamentos FOR ALL TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id));

DROP POLICY IF EXISTS "acesso por oficina" ON public.lancamento_itens;
CREATE POLICY "acesso por oficina" ON public.lancamento_itens FOR ALL TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_ativa(organization_id))
  WITH CHECK (public.can_access_org(organization_id) AND public.org_ativa(organization_id));