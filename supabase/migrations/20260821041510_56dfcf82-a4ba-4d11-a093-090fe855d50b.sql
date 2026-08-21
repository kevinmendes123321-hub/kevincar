revoke all on function public.plano_efetivo(uuid) from public, anon;
revoke all on function public.org_tem_recurso(text, uuid) from public, anon;
grant execute on function public.plano_efetivo(uuid) to authenticated, service_role;
grant execute on function public.org_tem_recurso(text, uuid) to authenticated, service_role;