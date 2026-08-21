create or replace function public.plano_efetivo(_org uuid)
returns plan_tier
language sql
stable
security definer
set search_path to 'public'
as $$
  select case
    when s.status = 'teste' and (s.teste_fim is null or s.teste_fim >= current_date) then 'premium'::plan_tier
    when s.status = 'ativa' then s.plano
    else null::plan_tier
  end
  from public.subscriptions s
  where s.organization_id = _org
  limit 1;
$$;

create or replace function public.org_tem_recurso(_feature text, _org uuid default public.current_org_id())
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select public.is_super_admin()
     or exists (
       select 1 from public.plan_features f
       where f.plano = public.plano_efetivo(_org)
         and f.feature = _feature
         and f.habilitado
     );
$$;

drop policy if exists "acesso por oficina" on public.despesas;
create policy "despesas leitura" on public.despesas for select using (can_access_org(organization_id));
create policy "despesas escrita" on public.despesas for insert with check (can_access_org(organization_id) and public.org_tem_recurso('financeiro_avancado', organization_id));
create policy "despesas atualizacao" on public.despesas for update using (can_access_org(organization_id) and public.org_tem_recurso('financeiro_avancado', organization_id)) with check (can_access_org(organization_id));
create policy "despesas remocao" on public.despesas for delete using (can_access_org(organization_id) and public.org_tem_recurso('financeiro_avancado', organization_id));

drop policy if exists "acesso por oficina" on public.produtos;
create policy "produtos leitura" on public.produtos for select using (can_access_org(organization_id));
create policy "produtos escrita" on public.produtos for insert with check (can_access_org(organization_id) and public.org_tem_recurso('estoque', organization_id));
create policy "produtos atualizacao" on public.produtos for update using (can_access_org(organization_id) and public.org_tem_recurso('estoque', organization_id)) with check (can_access_org(organization_id));
create policy "produtos remocao" on public.produtos for delete using (can_access_org(organization_id) and public.org_tem_recurso('estoque', organization_id));

drop policy if exists "acesso por oficina" on public.estoque_movimentacoes;
create policy "movimentacoes leitura" on public.estoque_movimentacoes for select using (can_access_org(organization_id));
create policy "movimentacoes escrita" on public.estoque_movimentacoes for insert with check (can_access_org(organization_id) and public.org_tem_recurso('estoque', organization_id));

drop policy if exists "acesso por oficina" on public.os_anexos;
create policy "anexos leitura" on public.os_anexos for select using (can_access_org(organization_id));
create policy "anexos escrita" on public.os_anexos for insert with check (can_access_org(organization_id) and public.org_tem_recurso('anexos_os', organization_id));
create policy "anexos atualizacao" on public.os_anexos for update using (can_access_org(organization_id) and public.org_tem_recurso('anexos_os', organization_id)) with check (can_access_org(organization_id));
create policy "anexos remocao" on public.os_anexos for delete using (can_access_org(organization_id) and public.org_tem_recurso('anexos_os', organization_id));

drop policy if exists "funcionarios da propria oficina" on public.funcionarios;
create policy "funcionarios leitura" on public.funcionarios for select using (can_access_org(organization_id));
create policy "funcionarios escrita" on public.funcionarios for insert with check (can_access_org(organization_id) and public.org_tem_recurso('equipe', organization_id));
create policy "funcionarios atualizacao" on public.funcionarios for update using (can_access_org(organization_id) and public.org_tem_recurso('equipe', organization_id)) with check (can_access_org(organization_id));
create policy "funcionarios remocao" on public.funcionarios for delete using (can_access_org(organization_id) and public.org_tem_recurso('equipe', organization_id));