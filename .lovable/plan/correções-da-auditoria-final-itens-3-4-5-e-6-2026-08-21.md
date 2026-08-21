# Correções da auditoria final — Itens 3, 4, 5 e 6

Plano de menor alteração segura. Nada implementado ainda.

---

## Item 3 — Assinatura vencida/suspensa não bloqueia dados centrais

### A. Problema confirmado
Consultado no banco: as tabelas `lancamentos`, `lancamento_itens`, `clientes`, `veiculos`, `servicos_catalogo` e `chamados_emergencia` têm uma única policy `ALL "acesso por oficina"` com `can_access_org(organization_id)` em USING e WITH CHECK. Nenhuma valida assinatura. O bloqueio hoje é só visual (`BloqueioScreen`), então uma chamada direta à API com sessão válida lê e grava normalmente.

### B. Correção proposta
Criar uma função auxiliar única e usá-la nas policies (não espalhar `org_tem_recurso`, que é por recurso e traria efeitos colaterais):

```sql
create or replace function public.org_ativa(_org uuid default public.current_org_id())
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_super_admin()
      or (_org is not null and public.plano_efetivo(_org) is not null);
$$;
```

`plano_efetivo` já retorna: plano contratado quando `status = 'ativa'`, `premium` quando `status = 'teste'` dentro do prazo, e NULL para `vencida`, `suspensa`, `cancelada` ou sem assinatura — exatamente a regra desejada.

Trocar a policy das 6 tabelas para `can_access_org(organization_id) and org_ativa(organization_id)` (USING e WITH CHECK).

Regra por status:
- **ativa** — acesso total ao plano contratado (recursos continuam filtrados por `org_tem_recurso`).
- **teste grátis válido** — acesso total como premium.
- **vencida / suspensa / cancelada** — sem leitura nem escrita nas tabelas centrais; dados permanecem intactos no banco e voltam ao reativar.
- **downgrade** — assinatura segue `ativa`, então nada é bloqueado aqui; apenas os recursos do plano inferior deixam de aparecer (comportamento atual).
- **super admin** — nunca bloqueado.

### C. Impacto
- Muda: cliente inadimplente para de conseguir ler/gravar OS, clientes, itens, veículos, serviços e chamados por API direta.
- Continua igual: login, `/configuracoes`, tela de bloqueio, painel de assinantes, telas de plano/cobrança — `organizations`, `organization_members`, `subscriptions`, `assinatura_pagamentos` e `plan_features` **não** entram na mudança, então renovação e reativação seguem funcionando.
- Portais públicos usam `service_role` (ignora RLS) e já checam `org_tem_recurso`; não mudam.

### D. Banco
Uma migration: cria `org_ativa`, recria as 6 policies. Sem alteração de dados.

### E. Código
Nenhum arquivo obrigatório. Opcional: mensagem de erro amigável já existe via `BloqueioScreen`.

### F. Riscos
- Rotinas internas que escrevem nessas tabelas com sessão de usuário durante inadimplência falhariam. Mitigação: rotinas de cobrança/renovação já rodam por `service_role` ou tocam só tabelas de assinatura.
- Organização sem linha em `subscriptions` ficaria bloqueada. Mitigação: conferir antes se toda org tem assinatura (mesmo `teste`) e criar as faltantes na própria migration.

### G. Testes
Simular no banco (`set role authenticated` + claim de um usuário) leitura de `lancamentos` com assinatura `ativa`, `teste` válido, `teste` expirado e `suspensa`; depois reativar e confirmar que os dados voltam.

---

## Item 4 — Permissões da equipe e dados financeiros

### A. Problema confirmado
`role_permissions` mostra que `mecanico`, `recepcao` e `staff` não têm `financeiro.ver`. Mas a policy de `lancamentos` é `ALL` por organização, e as colunas financeiras (`valor`, `desconto`, `valor_scanner`, `forma_pagamento`) e `lancamento_itens.custo_unitario`/`valor` estão na mesma tabela dos dados operacionais. RLS não filtra coluna, então hoje esses papéis conseguem ler valores pela API.

### B. Correção proposta (sem refatoração grande)
Três camadas pequenas:

1. **Views seguras para quem não tem `financeiro.ver`**: criar `public.os_operacional` e `public.os_itens_operacional` (`security_invoker = true`), projetando só campos operacionais (número, data, descrição, status, cliente, veículo/item, placa, responsável, observações, aprovação; nos itens: nome, tipo, quantidade — sem `valor` e sem `custo_unitario`). GRANT SELECT a `authenticated`.
2. **Policies por operação em `lancamentos` e `lancamento_itens`**: trocar a policy `ALL` por policies separadas.
   - SELECT: `can_access_org(...) and org_ativa(...) and has_permission('financeiro.ver')` — leitura direta da tabela (com valores) fica só para owner/gerente/financeiro.
   - INSERT/UPDATE/DELETE: `can_access_org(...) and org_ativa(...) and has_permission('os.editar' | 'os.criar')` — mecânico/recepção continuam criando e editando OS normalmente.
3. **Front lê pela view quando falta a permissão**: nas telas de OS/agenda que listam lançamentos, escolher a origem conforme `has_permission('financeiro.ver')` (já disponível no contexto de permissões do app) e ocultar totais/custos para quem não tem.

Relatórios e KPIs financeiros já passam por `financeiro.functions.ts`; acrescentar checagem explícita de `financeiro.ver` no servidor.

### C. Impacto
- Muda: mecânico/recepção deixam de receber valores, custos, margem e consolidados — inclusive por chamada direta.
- Continua igual: criar, editar, mudar status, anexar fotos, ver cliente/item/serviço/observações/responsável.

### D. Banco
Migration: duas views, policies novas em `lancamentos` e `lancamento_itens`, GRANTs das views.

### E. Código
- `src/routes/ordens.tsx` (e telas que consultam `lancamentos`, incluindo dashboard e agenda→OS): origem condicional e ocultação de valores.
- `src/lib/financeiro.functions.ts`, `src/lib/despesas.functions.ts`: exigir `financeiro.ver`.

### F. Riscos
- Alguma tela ainda pedir colunas financeiras para papel sem permissão → erro/lista vazia. Mitigação: mapear todas as queries a `lancamentos`/`lancamento_itens` antes de aplicar e ajustar na mesma entrega.
- Escrita por quem não pode ver valor: UPDATE não exige SELECT, mas o app costuma reler o registro. Mitigação: após salvar, reler pela view quando faltar a permissão.

### G. Testes
Criar usuário `mecanico` de teste: confirmar que abre e edita OS, e que `select valor from lancamentos` retorna vazio; usuário `owner` continua vendo tudo.

---

## Item 5 — GRANTs para `anon`

### A. Problema confirmado
`pg_class.relacl` mostra `anon=arwdDxtm` (todos os privilégios) em: `agenda_bloqueios`, `agenda_config`, `agendamentos`, `app_roles`, `assinatura_pagamentos`, `convites_acesso`, `despesas`, `estoque_movimentacoes`, `expediente`, `funcionarios`, `lancamento_itens`, `organization_members`, `organizations`, `os_anexos`, `plan_features`, `produtos`, `role_permissions`, `servicos_catalogo`, `subscription_history`, `subscriptions`. Além disso, várias policies estão em `{public}` em vez de `{authenticated}` (`despesas`, `produtos`, `funcionarios`, `os_anexos`, `estoque_movimentacoes`).

### B. Correção proposta
- `REVOKE ALL ON <tabela> FROM anon` em todas as tabelas acima **exceto `plan_features`**, que tem policy pública legítima de leitura (tabela de preços/recursos). Para ela: manter apenas `GRANT SELECT TO anon`, revogando escrita.
- Garantir `GRANT SELECT, INSERT, UPDATE, DELETE TO authenticated` e `GRANT ALL TO service_role` onde já é o caso.
- Recriar as policies `{public}` de `despesas`, `produtos`, `funcionarios`, `os_anexos`, `estoque_movimentacoes` como `TO authenticated`.

### C. Impacto
Nada muda para usuários logados. Páginas públicas (`/inicio`, `/acompanhar/$token`, `/confirmar/$token`, portal de emergência) usam `service_role` em server functions, não `anon`.

### D. Banco
Uma migration só de GRANT/REVOKE e recriação de policies.

### E. Código
Nenhum.

### F. Riscos
Alguma leitura anônima esquecida via cliente publishable. Mitigação: antes de aplicar, varrer o código por consultas feitas fora de sessão e testar as 4 rotas públicas.

### G. Testes
Com a chave publishable e sem sessão, tentar `select` em `produtos`/`funcionarios` e esperar erro de permissão; abrir as rotas públicas e conferir que continuam carregando.

---

## Item 6 — Portais públicos sem rate limit

### A. Problema confirmado
`consultarOS` e `decidirOrcamento` (`src/lib/portal.functions.ts`) e `consultarAgendamento` e `responderAgendamento` (`src/lib/agenda-portal.functions.ts`) não chamam `consumirTentativa`. A infraestrutura já existe: `src/lib/rate-limit.server.ts` + RPC `consumir_tentativa` + tabela `verificacao_rate_limit` (hoje usada só no onboarding).

### B. Correção proposta
Reaproveitar `consumirTentativa` (que já combina IP + escopo e aplica janelas de 1 min e 1 hora). Para permitir limites diferentes por rota, ampliar a função com parâmetros opcionais de limite, mantendo os padrões atuais.

Política sugerida:

| Ação | Escopo | Janela curta | Janela longa |
|---|---|---|---|
| Consultar OS | IP + `os` | 20/min | 120/h |
| Decidir orçamento | IP + token | 5/min | 20/h |
| Consultar agendamento | IP + `agenda` | 20/min | 120/h |
| Confirmar/cancelar agendamento | IP + token | 5/min | 20/h |

Consultas usam escopo por IP (barra scraping sem punir um cliente que recarrega); decisões usam IP + token (impede marteladas no mesmo link). Nada de serviço externo.

### C. Impacto
Cliente legítimo não percebe diferença. Flood recebe a mensagem padrão de "muitas tentativas".

### D. Banco
Nenhuma migration — tabela e RPC já existem.

### E. Código
- `src/lib/rate-limit.server.ts`: limites configuráveis.
- `src/lib/portal.functions.ts` e `src/lib/agenda-portal.functions.ts`: chamada no início de cada handler.

### F. Riscos
Vários clientes atrás do mesmo IP (rede da empresa) atingirem o limite. Mitigação: limites de consulta folgados (20/min) e limites apertados só nas ações de escrita.

### G. Testes
Disparar 30 chamadas seguidas de `consultarOS` e verificar bloqueio a partir da 21ª; repetir `decidirOrcamento` no mesmo token e confirmar bloqueio na 6ª; conferir que o fluxo normal (1 consulta + 1 decisão) passa.

---

## Ordem de execução sugerida
1. Item 5 (risco quase zero)
2. Item 6 (isolado, sem banco)
3. Item 3 (migration + verificação de assinaturas)
4. Item 4 (maior superfície de front)
