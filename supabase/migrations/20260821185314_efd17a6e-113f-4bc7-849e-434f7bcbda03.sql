-- agendamentos
drop policy if exists "agendamentos escrita" on public.agendamentos;
create policy "agendamentos escrita" on public.agendamentos for insert to authenticated
  with check (can_access_org(organization_id) and org_tem_recurso('agenda', organization_id) and org_ativa(organization_id));
drop policy if exists "agendamentos atualizacao" on public.agendamentos;
create policy "agendamentos atualizacao" on public.agendamentos for update to authenticated
  using (can_access_org(organization_id) and org_tem_recurso('agenda', organization_id) and org_ativa(organization_id))
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "agendamentos remocao" on public.agendamentos;
create policy "agendamentos remocao" on public.agendamentos for delete to authenticated
  using (can_access_org(organization_id) and org_tem_recurso('agenda', organization_id) and org_ativa(organization_id));

-- produtos
drop policy if exists "produtos escrita" on public.produtos;
create policy "produtos escrita" on public.produtos for insert to authenticated
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "produtos atualizacao" on public.produtos;
create policy "produtos atualizacao" on public.produtos for update to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id))
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "produtos remocao" on public.produtos;
create policy "produtos remocao" on public.produtos for delete to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id));

-- despesas
drop policy if exists "despesas escrita" on public.despesas;
create policy "despesas escrita" on public.despesas for insert to authenticated
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "despesas atualizacao" on public.despesas;
create policy "despesas atualizacao" on public.despesas for update to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id))
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "despesas remocao" on public.despesas;
create policy "despesas remocao" on public.despesas for delete to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id));

-- funcionarios
drop policy if exists "funcionarios escrita" on public.funcionarios;
create policy "funcionarios escrita" on public.funcionarios for insert to authenticated
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "funcionarios atualizacao" on public.funcionarios;
create policy "funcionarios atualizacao" on public.funcionarios for update to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id))
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "funcionarios remocao" on public.funcionarios;
create policy "funcionarios remocao" on public.funcionarios for delete to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id));

-- os_anexos
drop policy if exists "anexos escrita" on public.os_anexos;
create policy "anexos escrita" on public.os_anexos for insert to authenticated
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "anexos atualizacao" on public.os_anexos;
create policy "anexos atualizacao" on public.os_anexos for update to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id))
  with check (can_access_org(organization_id) and org_ativa(organization_id));
drop policy if exists "anexos remocao" on public.os_anexos;
create policy "anexos remocao" on public.os_anexos for delete to authenticated
  using (can_access_org(organization_id) and org_ativa(organization_id));

-- estoque_movimentacoes
drop policy if exists "movimentacoes escrita" on public.estoque_movimentacoes;
create policy "movimentacoes escrita" on public.estoque_movimentacoes for insert to authenticated
  with check (can_access_org(organization_id) and org_ativa(organization_id));