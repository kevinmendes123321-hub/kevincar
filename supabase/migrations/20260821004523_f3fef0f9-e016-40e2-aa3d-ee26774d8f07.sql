REVOKE EXECUTE ON FUNCTION public.has_permission(text, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.current_org_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_permission(text, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_org_role(uuid) TO authenticated, service_role;