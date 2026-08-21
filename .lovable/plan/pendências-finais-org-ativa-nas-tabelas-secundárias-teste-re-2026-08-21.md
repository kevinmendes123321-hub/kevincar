# Pendências finais — `org_ativa` nas tabelas secundárias + teste real de `financeiro.ver`

## 1. O que a verificação nas policies atuais mostrou

Consultei as policies das 6 tabelas. Situação real hoje:

| Tabela | SELECT | INSERT / UPDATE / DELETE |
|---|---|---|
| agendamentos | `can_access_org` + `org_tem_recurso('agenda')` | só `can_access_org` |
| produtos | `can_access_org` + `org_tem_recurso('estoque')` | só `can_access_org` |
| despesas | `can_access_org` + `org_tem_recurso('financeiro_avancado')` | só `can_access_org` |
| funcionarios | `can_access_org` + `org_tem_recurso('equipe')` | só `can_access_org` |
| os_anexos | `can_access_org` + `org_tem_recurso('anexos_os')` | só `can_access_org` |
| estoque_movimentacoes | `can_access_org` + `org_tem_recurso('estoque')` | INSERT só `can_access_org` (não há UPDATE/DELETE) |

Ou seja: **a leitura já está bloqueada** para assinatura vencida/suspensa/cancelada/teste expirado, porque `org_tem_recurso` chama `plano_efetivo`, que devolve NULL nesses casos. **A escrita não está** — uma empresa inadimplente ainda consegue gravar por API direta.

A lacuna é exatamente nas policies de escrita.

## 2. Correção proposta (menor alteração possível)

Uma migration que recria **apenas as policies de escrita** dessas 6 tabelas, acrescentando `and org_ativa(organization_id)` à condição atual. Nenhuma policy de SELECT é tocada, nenhum GRANT muda, nenhum dado é alterado.

Exemplo do padrão aplicado:

```sql
drop policy "produtos escrita" on public.produtos;
create policy "produtos escrita" on public.produtos for insert to authenticated
  with check (can_access_org(organization_id) and org_ativa(organization_id));
-- idem para atualizacao (using + with check) e remocao (using)
```

Comportamento resultante:
- **ativa** e **teste válido** — tudo normal.
- **vencida / suspensa / cancelada / teste expirado** — sem leitura e sem escrita nessas tabelas; dados intactos no banco.
- **reativação** — acesso volta imediatamente, sem perda.
- **downgrade de plano ativo** — `org_ativa` continua verdadeira; só o gate de recurso do plano se aplica (comportamento atual).
- **super admin** — `org_ativa` já retorna true.
- **service_role** — ignora RLS; rotas públicas e funções de servidor não mudam.

## 3. Validação prática de `financeiro.ver`

Hoje não existe nenhum usuário com papel `mecanico` ou `recepcao` no banco — todos os membros são `owner`. Para o teste vou:

1. Criar um usuário de teste em uma oficina com assinatura ativa (Kevin Car), com papel `mecanico`.
2. Rodar, na sessão desse usuário: leitura de `lancamentos`/`lancamento_itens` (deve vir vazio/negado), leitura de `os_operacional` e `os_itens_operacional` (deve funcionar), abertura e edição de OS, leitura de cliente, item/veículo, serviço, observações e status, e uso da Agenda.
3. Conferir na interface que faturamento, custo, lucro, margem, KPIs e relatórios financeiros aparecem mascarados/ocultos.
4. Repetir a leitura financeira como `owner` para confirmar que continua completa.
5. Remover o usuário de teste ao final (ou mantê-lo desativado, se você preferir manter para futuras conferências).

## 4. Bateria de testes que será executada

Os 10 testes da sua lista, incluindo: assinatura ativa e teste válido acessando normalmente; cancelada, suspensa e teste expirado sem ler nem gravar; reativação devolvendo acesso sem perda; usuário `mecanico` operando OS; bloqueio financeiro por interface e por API; owner intacto; e verificação de que Agenda, Estoque, Despesas, Funcionários e Anexos seguem funcionando.

Os testes de status de assinatura serão feitos alternando o status de uma oficina de teste (não a Kevin Car) e revertendo ao final.

## 5. Escopo

Apenas a migration de policies de escrita e os testes. Nenhum arquivo de código da aplicação será alterado.
