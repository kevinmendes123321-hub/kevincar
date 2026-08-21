REVOKE EXECUTE ON FUNCTION public.criar_convite_com_limite(text, org_member_role, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.definir_acesso_membro(uuid, boolean) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.limite_usuarios(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.ocupacao_acessos(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.criar_convite_com_limite(text, org_member_role, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.definir_acesso_membro(uuid, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.limite_usuarios(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.ocupacao_acessos(uuid) TO authenticated, service_role;