# Migração do backend para um Supabase próprio

## Primeiro, o ponto que muda tudo

Preciso ser direto antes de qualquer passo: **eu não consigo executar a maior parte desta migração de dentro do Lovable.**

Três bloqueios reais, verificados agora:

1. **Não tenho acesso ao schema `auth`.** Tentei consultar `auth.users` e recebi `permission denied for schema auth`. Sem isso não consigo ler, exportar nem migrar usuários, e-mails ou hashes de senha.
2. **Não tenho a `SUPABASE_SERVICE_ROLE_KEY`.** No Lovable Cloud ela é gerenciada pela plataforma e não é exposta. Ela é justamente o que permitiria exportar o Auth.
3. **Não consigo criar projetos na sua conta Supabase nem rodar `pg_dump`.** Dumps completos não são permitidos pelo ambiente.

Ou seja: a migração é viável, mas **executada por você**, com o Lovable atuando como preparador do material e validador. O plano abaixo assume esse formato.

## O tamanho real do trabalho

Levantei as contagens atuais. O volume de dados é pequeno:

| Tabela | Registros |
|---|---|
| organizations | 12 |
| organization_members | 12 |
| app_roles | 1 |
| veiculos | 17 |
| lancamentos | 159 |
| lancamento_itens | 6 |
| servicos_catalogo | 18 |
| subscriptions | 12 |
| subscription_history | 21 |
| assinatura_pagamentos | 1 |
| produtos | 1 |
| asaas_webhook_eventos | 4 |
| clientes, funcionarios, agendamentos, os_anexos, estoque_movimentacoes, chamados_emergencia | 0 |

Total na casa de 250 linhas. Isso é excelente: a migração de dados é trivial. **O risco concentra-se quase inteiramente no Auth.**

Observação relevante: `clientes` está com 0 registros enquanto `veiculos` e `lancamentos` têm dados. Isso já é o estado atual e será replicado como está — não é efeito da migração.

## Etapa 1 — Backup completo (feito antes de tudo)

Você exporta pelo produto Lovable: **Cloud → Advanced settings → Export data**.

Guarde duas cópias em locais distintos, fora do Lovable e fora do novo Supabase.

Como complemento, eu gero exports CSV tabela a tabela e deixo em arquivos para download. Isso não substitui o export oficial — é a segunda cópia.

## Etapa 2 — Geração do schema

Eu produzo um arquivo SQL único e ordenado com:

- extensões
- enums (`app_role`, `org_member_role`, `plan_tier`, `subscription_status`)
- as 29 tabelas com tipos, defaults e nullability idênticos
- primary keys, foreign keys, CHECK e UNIQUE
- índices
- as 34 funções (incluindo as 30 `SECURITY DEFINER`)
- os 46 triggers
- views (`os_operacional`, `produtos_operacional`)
- GRANTs
- todas as policies RLS

Esse arquivo você executa no SQL Editor do seu Supabase novo.

## Etapa 3 — Auth (a parte crítica)

Aqui está o nó. Você tem duas rotas:

**Rota A — transferência de projeto Supabase.** Como o Lovable Cloud já roda sobre Supabase, existe a possibilidade de solicitar a transferência do projeto para a sua conta. Isso preserva IDs, hashes de senha e tudo mais automaticamente, sem migração manual de Auth. É de longe a rota mais segura. Requer falar com o suporte do Lovable.

**Rota B — migração manual do Auth.** Exige acesso ao schema `auth` do projeto atual, que nem você nem eu temos hoje. Sem os hashes, os usuários precisariam redefinir senha — o que viola seu requisito explícito.

Recomendo tentar a Rota A antes de qualquer outra coisa. Se ela for viável, boa parte deste plano deixa de ser necessária.

## Etapa 4 — Importação de dados

Só depois que os usuários existirem no novo `auth.users` com os mesmos IDs.

Ordem respeitando as FKs reais:

```text
organizations
  → organization_members, app_roles, subscriptions
  → clientes → veiculos
  → funcionarios
  → produtos, servicos_catalogo
  → lancamentos → lancamento_itens
  → estoque_movimentacoes
  → agendamentos → agenda_bloqueios
  → os_anexos
  → subscription_history, assinatura_pagamentos
  → demais tabelas
```

**Triggers durante a importação.** Estes reescrevem dados no INSERT e precisam ser desabilitados no Supabase NOVO durante a carga:

- `set_org_id` — sobrescreveria `organization_id`
- `set_lancamento_numero` — regeraria a numeração das OS
- `validar_vinculos_*` — bloqueariam inserts fora de ordem
- `set_updated_at` / `update_updated_at_column` — sobrescreveriam datas

Desabilitar com `ALTER TABLE ... DISABLE TRIGGER USER` no novo projeto, importar, reabilitar. Nada é tocado no backend atual.

## Etapa 5 — Storage

Recriar o bucket `emergencia` como privado, com as mesmas policies. Como `chamados_emergencia` está zerado, provavelmente não há arquivos a migrar — confirmo isso na execução.

## Etapa 6 — Variáveis na Vercel

**Públicas:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`

**Servidor:** `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID`, `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_ENV`, `APP_URL`

A `SUPABASE_SERVICE_ROLE_KEY` vem exclusivamente do seu novo projeto. Nunca com prefixo `VITE_`.

O código não precisa de alteração: já lê tudo via `process.env` dentro de handlers e `import.meta.env` no cliente.

## Etapa 7 — Staging e validação

Deploy de preview na Vercel apontando para o novo Supabase. Produção intocada.

Validações:

- contagem por tabela, comparada com a tabela acima
- conferência de UUIDs por amostragem em todas as tabelas
- zero registros órfãos
- login real: super admin, owner e usuário comum
- isolamento multi-tenant: usuário da org A não alcança dados da org B por listagem, URL ou Server Function
- `can_access_org()` e as funções `SECURITY DEFINER`
- fluxos: criar conta, recuperar senha, convites, OS, clientes, veículos, financeiro, estoque, agenda, anexos
- Asaas: cobrança, PIX, confirmação, idempotência, `asaas_webhook_eventos`

O webhook do Asaas permanece apontado para o endereço atual durante toda essa fase.

## Etapa 8 — Relatório e aprovação

Entrego o relatório com todos os itens que você listou, incluindo confirmação explícita de que o Lovable Cloud segue intacto. Nada de produção muda sem sua aprovação.

## Etapa 9 — Corte (só após aprovação)

Variáveis de produção da Vercel → `APP_URL` → URLs permitidas do Supabase Auth → webhook do Asaas → domínio. Nessa ordem.

## Rollback

Reverter as variáveis da Vercel para o backend antigo e manter o webhook no endereço original. O backend atual é preservado por no mínimo 30 dias após o corte. Nenhum `DROP`, `TRUNCATE` ou `DELETE` em massa em nenhum momento, em nenhum dos dois lados.

## O que eu executo neste plano

Exports CSV, geração do arquivo de schema, scripts de importação com ordem e tratamento de triggers, scripts de validação e comparação, e o relatório final.

## O que depende de você

Criar o projeto Supabase, rodar o schema, resolver o Auth (idealmente pela transferência de projeto), cadastrar as variáveis na Vercel e aprovar o corte.

## Decisão antes de começar

Vale tentar a transferência do projeto Supabase para a sua conta antes de investir na migração manual. Se der certo, o problema do Auth desaparece por completo e o resto vira apenas reconfiguração de hospedagem.
