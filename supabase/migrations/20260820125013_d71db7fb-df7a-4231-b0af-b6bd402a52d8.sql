DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['clientes','veiculos','servicos_veiculo','lancamentos','chamados_emergencia','emergencia_config','push_subscriptions']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN organization_id SET DEFAULT COALESCE(public.current_org_id(), public.default_org_id())', t);
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION public.set_org_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_super_admin(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.current_org_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.default_org_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.can_access_org(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_org_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.default_org_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.can_access_org(uuid) TO authenticated, service_role;