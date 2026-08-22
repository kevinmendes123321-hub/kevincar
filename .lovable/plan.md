# Auditoria — Migração do banco do Gestor Pro para um projeto Supabase próprio

Somente auditoria. Nada foi alterado, executado ou excluído.

## Observação essencial antes de tudo

O banco do Lovable Cloud **já é um projeto Supabase gerenciado**. Não é um Postgres genérico. Isso muda a natureza do trabalho: não é uma migração de tecnologia, é uma **transferência de projeto Supabase gerenciado → projeto Supabase na sua própria conta**. Schema, RLS, funções, triggers, enums, Auth e Storage são exatamente os mesmos produtos dos dois lados, o que reduz drasticamente o risco.

## 1. Estado atual do banco

Extensões: `plpgsql`, `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault`.

Tipos ENUM próprios: `app_role`, `org_member_role`, `plan_tier`, `subscription_status`.

Views: `os_operacional`, `os_itens_operacional`, `produtos_operacional` (mascaram valores financeiros por permissão).

Funções: 30 funções em `public`, quase todas `SECURITY DEFINER`. Triggers: 46.
Policies RLS: presentes em todas as 28 tabelas de dados (nenhuma tabela sem policy).
Sem sequências: todas as PKs são `uuid` com `gen_random_uuid()` — **nenhum ID muda na migração**.

### Registros por tabela

| Tabela | Registros |
|---|---|
| lancamentos | 159 |
| role_permissions | 40 |
| plan_features | 29 |
| subscription_history | 20 |
| servicos_catalogo | 18 |
| veiculos | 17 |
| verificacao_rate_limit | 16 |
| organizations | 11 |
| organization_members | 11 |
| subscriptions | 11 |
| lancamento_itens | 6 |
| asaas_webhook_eventos | 4 |
| app_roles | 1 |
| assinatura_pagamentos | 1 |
| emergencia_config | 1 |
| produtos | 1 |
| clientes | 0 |
| veiculos/agenda/estoque/despesas/anexos/convites/funcionarios/expediente/chamados/push | 0 |

Storage: bucket `emergencia` existe e está **vazio (0 arquivos)**. Nenhum anexo de OS foi enviado ainda.

### Dado que exige atenção

`clientes` tem **0 registros**, mas 159 lançamentos e 17 veículos existem. Todos os 159 lançamentos e os 17 veículos têm `cliente_id` nulo — o cadastro de clientes nunca foi populado nesta base. Não há órfãos: nenhuma FK aponta para linha inexistente em nenhuma tabela verificada.

## 2. Autenticação

- Usuários vivem no schema `auth` do próprio Supabase (`auth.users`), gerenciado pelo Supabase Auth — não por código do app.
- Senhas são hashes bcrypt guardados pelo Auth; o app nunca vê senha.
- 11 membros em `organization_members`, cada um ligado a um `user_id` de `auth.users`.
- **Nenhuma coluna de usuário tem FK para `auth.users`** (correto — é a prática recomendada). Colunas afetadas: `organization_members.user_id`, `app_roles.user_id`, `funcionarios.user_id`, `convites_acesso.user_id/convidado_por`, `push_subscriptions.user_id`, `subscription_history.admin_user_id`, `assinatura_pagamentos.registrado_por`, `agendamentos.created_by`, `agenda_bloqueios.created_by`, `estoque_movimentacoes.created_by`.
- Como não há FK, se os `user_id` mudarem na migração esses vínculos **quebram silenciosamente**, sem erro do banco. Esse é o maior risco de toda a operação.
- É possível migrar usuários preservando o mesmo `id` e o mesmo hash de senha entre projetos Supabase, sem forçar ninguém a criar conta nova — mas isso depende de acesso administrativo aos dois projetos.

## 3. Compatibilidade com Supabase

| Item | Situação |
|---|---|
| Tabelas, colunas, tipos, PKs, FKs, CHECKs, UNIQUEs | Compatível diretamente |
| ENUMs e views | Compatível diretamente |
| Funções e triggers | Compatível diretamente |
| Policies RLS e GRANTs | Compatível diretamente |
| Extensões usadas | Compatível diretamente |
| Usuários do Auth | Requer atenção especial (preservar `id` e hash) |
| Storage (bucket `emergencia`) | Compatível — hoje vazio, sem esforço |
| Segredos (Asaas, chaves de API) | Precisa ser recriado manualmente no novo projeto |
| Webhook do Asaas (`/api/public/asaas-webhook`) | Precisa de adaptação: a URL do app e o token precisam ser reconfigurados no painel Asaas |
| Server functions do app (`VITE_SUPABASE_*`, `SUPABASE_*`) | Precisa de adaptação: apontar para o novo projeto |
| Integração gerenciada do Lovable com o backend | Requer atenção especial: hoje a conexão é gerenciada automaticamente; sair dela significa manter as variáveis manualmente |

## 4. Riscos de perda ou alteração de dados

1. **`user_id` divergente** — sem FK, um `id` diferente no novo Auth desassocia usuários de organizações, papéis e histórico, sem nenhum erro visível. Risco alto.
2. **Cascatas amplas** — `organizations` é pai com `ON DELETE CASCADE` de quase tudo (clientes, veículos, lançamentos, assinaturas, produtos, agenda). Excluir uma organização apaga a oficina inteira. Não é problema da migração em si, mas qualquer script de limpeza mal escrito destrói tudo de uma vez.
3. **`ON DELETE SET NULL`** em `veiculos.cliente_id`, `lancamentos.cliente_id/veiculo_id/responsavel_id`, `lancamento_itens.servico_id`, `agendamentos.lancamento_id`, `estoque_movimentacoes.lancamento_id` — apagar um pai não apaga o filho, mas rompe o vínculo histórico.
4. **UNIQUEs sensíveis à ordem de importação** — `subscriptions.organization_id`, `organization_members.user_id`, `agenda_config.organization_id`, `app_roles(user_id, role)`, `plan_features(plano, feature)`, `role_permissions(role, permission)`. Reimportar duas vezes gera conflito; importar parcialmente gera duplicidade em tabelas de configuração.
5. **Ordem de inserção obrigatória** — `organizations` primeiro, depois clientes/funcionários/produtos/serviços, depois veículos, depois lançamentos, depois itens/movimentações/anexos/agenda. Fora de ordem, as FKs rejeitam.
6. **Triggers `SECURITY DEFINER` durante a importação** — `set_org_id`, `set_lancamento_numero` e os validadores de vínculo rodam em cada INSERT e podem reescrever `organization_id` ou `numero` durante a carga, alterando os dados importados.
7. **Segredos não migram** — `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_ENV`, `LOVABLE_API_KEY` precisam ser recriados. Sem eles, cobrança e webhook param.
8. **Janela de cobrança** — enquanto o webhook do Asaas apontar para o app antigo, pagamentos confirmados nesse intervalo não atualizam a assinatura no banco novo.

Nada disso foi corrigido — apenas reportado.

## 5. Estratégia segura recomendada

```text
Backup completo  →  Novo projeto Supabase  →  Schema  →  Auth  →  Dados
      →  Storage  →  Segredos  →  Validação  →  App em staging
      →  Troca  →  Período de segurança (banco antigo intacto)
```

1. **Backup** — exportar todos os dados pelo recurso de exportação do Lovable Cloud (Cloud → Advanced settings → Export data) e, em paralelo, gerar um CSV por tabela como segunda cópia.
2. **Criar o projeto Supabase novo**, vazio, sem tocar no atual.
3. **Schema primeiro, sem dados** — aplicar extensões, enums, tabelas, GRANTs, RLS, funções, triggers e views na mesma ordem das migrações existentes.
4. **Auth antes dos dados** — migrar `auth.users` preservando `id` e hash de senha. Conferir que os 11 `user_id` de `organization_members` existem no novo Auth antes de qualquer outra importação.
5. **Desativar temporariamente os triggers de escrita** durante a carga (`set_org_id`, `set_lancamento_numero`, validadores) e reativá-los ao final, para que os valores originais sejam preservados byte a byte.
6. **Importar na ordem de dependência** descrita no item 5 dos riscos.
7. **Storage** — hoje vazio; apenas recriar o bucket `emergencia` como privado com as mesmas policies.
8. **Segredos** — recriar Asaas e demais chaves no novo projeto.
9. **Validar** (seção 6) antes de qualquer troca.
10. **Trocar o app** apontando as variáveis para o novo projeto, e só então reconfigurar a URL do webhook Asaas.
11. **Período de segurança** — manter o projeto antigo intacto e sem escrita por pelo menos 30 dias.

## 6. Validação obrigatória antes da troca

- Contagem de registros idêntica nas 28 tabelas.
- Conjunto de `id` idêntico (comparar hash/checksum das listas de UUID) em organizations, clientes, veículos, lançamentos, itens, assinaturas e histórico.
- Vínculos: nenhum órfão em nenhuma FK, mesmo total de `cliente_id` nulos (hoje 159 lançamentos e 17 veículos).
- Somas financeiras conferindo: total de `lancamentos.valor`, desconto, `valor_scanner`, itens e pagamentos de assinatura.
- Numeração de OS por organização preservada (`lancamentos.numero` sem lacunas nem repetição).
- Todos os 11 `user_id` resolvendo para um usuário no novo Auth, com o mesmo e-mail.
- Login real testado com pelo menos duas contas: o dono e um membro comum.
- RLS testada de fato: um membro da oficina A não pode ler dados da oficina B.
- Views operacionais escondendo valores para quem não tem permissão financeira.
- Bucket `emergencia` presente e privado.
- Webhook Asaas respondendo no novo endereço.

A migração só é considerada concluída quando todos esses pontos passarem.

## 7. Rollback

O banco atual permanece **intacto e sem alterações** durante toda a operação — a migração é uma cópia, nunca um movimento. Para voltar:

1. Reapontar as variáveis de conexão do app para o projeto atual.
2. Reconfigurar a URL do webhook Asaas para o endereço antigo.
3. Reprocessar manualmente os eventos Asaas recebidos durante a janela (a tabela `asaas_webhook_eventos` guarda o payload com idempotência, então nada se perde).

Como nada é apagado do lado antigo, o rollback é imediato e sem perda. O risco real do rollback é apenas o de dados **criados no Supabase novo** depois da troca: por isso a janela entre troca e confirmação deve ser curta e monitorada.

## 8. Ordem exata das próximas etapas

1. Você decide se realmente quer sair do backend gerenciado (ver pergunta abaixo).
2. Exportar backup completo e guardar fora das duas plataformas.
3. Criar o projeto Supabase novo e aplicar somente o schema.
4. Migrar Auth e conferir os 11 `user_id`.
5. Importar dados na ordem de dependência, com triggers desativados.
6. Recriar bucket e segredos.
7. Rodar a validação completa da seção 6.
8. Testar o app em staging apontando para o novo projeto.
9. Trocar produção e reconfigurar o webhook Asaas.
10. Manter o banco antigo preservado por 30 dias.

## Ponto a decidir antes de seguir

Como o Lovable Cloud já é Supabase, vale confirmar o objetivo: se for **ter acesso direto ao painel Supabase e ser dono da conta**, a migração faz sentido. Se for apenas **backup, exportação de dados ou acesso SQL**, isso já é possível hoje sem migrar nada — e migrar traria risco sem ganho.
