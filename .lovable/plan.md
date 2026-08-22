# Pacote de migração — Supabase próprio + Vercel

Sem depender de transferência de projeto. Senhas serão redefinidas pelos usuários; nenhum outro dado se perde. O Lovable Cloud atual permanece intacto: tudo que eu gerar é material para você executar no projeto NOVO.

## Verificações já feitas

**Volume de dados (real, consultado agora):**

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
| clientes, funcionarios, agendamentos, agenda_bloqueios, os_anexos, estoque_movimentacoes, chamados_emergencia, convites_acesso | 0 |

**O problema do Auth tem solução.** Não tenho acesso ao schema `auth` (`permission denied`), então não consigo listar `auth.users`. Mas consultei `organization_members` e o cenário é o melhor possível:

- são exatamente **12 usuários**, todos com role `owner`;
- **1 usuário por organização**, relação 1:1, sem nenhum usuário compartilhado entre orgs;
- cada organização tem um e-mail preenchido em `organizations.email`, o que me permite reconstruir a lista `user_id → e-mail → organização → role` sem tocar no schema `auth`;
- o `super_admin` é um único registro em `app_roles`, o usuário `fe0cfaea-…`, dono da organização "Kevin Car".

**Ponto que preciso confirmar com você:** `organizations.email` é o e-mail de contato da empresa. Na maioria dos casos é o mesmo e-mail de login, mas não posso garantir isso sem ler `auth.users`. Vou gerar a planilha com os 12 pares para você conferir um a um antes da criação dos usuários. Se algum estiver errado, você corrige na planilha e o script usa o valor corrigido.

## 1. Estratégia de Auth

Ordem de tentativa, da melhor para a alternativa:

**Preferencial — recriar com os UUIDs originais.** A Admin API do Supabase (`auth.admin.createUser`) aceita um `id` explícito. Se o seu projeto novo aceitar, criamos os 12 usuários com exatamente os mesmos UUIDs, `email_confirm: true` e **sem senha**. Nesse caso nada precisa ser remapeado: `organization_members`, `app_roles`, `created_by`, `registrado_por` e todas as demais referências entram idênticas.

O primeiro script do pacote é justamente um teste dessa capacidade: cria um usuário descartável com UUID fixo no projeto novo, confere se o id foi respeitado, e apaga. Só depois seguimos.

**Alternativa — mapa de IDs.** Se o `id` explícito não for aceito, gero um `mapa_usuarios.csv` com `user_id_antigo → user_id_novo` e o script de importação aplica o mapa em **todas** as colunas que referenciam usuários:

```text
organization_members.user_id      app_roles.user_id
funcionarios.user_id              convites_acesso.user_id, convidado_por
agendamentos.created_by           agenda_bloqueios.created_by
estoque_movimentacoes.created_by  assinatura_pagamentos.registrado_por
subscription_history.admin_user_id
push_subscriptions.user_id
```

O script falha e aborta se encontrar qualquer `user_id` sem correspondência no mapa — nunca insere um vínculo "no escuro". Como cada organização tem um único dono, a validação final confere par a par que dono e organização continuam casados.

**Senhas.** Nenhuma senha é criada, inventada ou transportada. Usuários entram por "Esqueci minha senha" no novo ambiente. Nada de senha padrão, nada de senha em tabela, nada em texto puro.

## 2. Arquivos do pacote

Tudo gerado em `/mnt/documents/migracao/`:

| Arquivo | Função |
|---|---|
| `00-INSTRUCOES.md` | Ordem exata de execução, passo a passo |
| `01-schema.sql` | Extensões, enums, 29 tabelas, PKs, FKs, CHECKs, UNIQUEs, índices |
| `02-funcoes-triggers.sql` | 34 funções (incl. 30 SECURITY DEFINER), 46 triggers, views `os_operacional` e `produtos_operacional` |
| `03-grants-rls.sql` | GRANTs por tabela e todas as policies RLS |
| `04-teste-uuid-auth.md` | Teste de criação de usuário com UUID explícito |
| `05-usuarios.csv` | Os 12 pares `user_id / e-mail / organização / role` para você conferir |
| `06-criar-usuarios.ts` | Cria os usuários via Admin API, com ou sem mapa |
| `07-desativar-triggers.sql` | `DISABLE TRIGGER USER` nas tabelas de carga |
| `dados/*.csv` | Um CSV por tabela, na ordem de dependência |
| `08-importar.sql` | `COPY` de todos os CSVs, na ordem correta |
| `09-reativar-triggers.sql` | `ENABLE TRIGGER USER` |
| `10-validar.sql` | Contagens, UUIDs, órfãos, vínculos, numeração de OS, somas financeiras |
| `11-storage.md` | Recriação do bucket `emergencia` privado e suas policies |
| `12-vercel-env.md` | Lista de variáveis, quais são públicas e quais são de servidor |

## 3. Ordem de execução

```text
 1. Backup oficial: Cloud → Advanced settings → Export data
 2. Criar o projeto Supabase novo
 3. Rodar 01, 02, 03 no SQL Editor
 4. Rodar o teste 04  → decide se preserva UUID ou usa mapa
 5. Conferir 05-usuarios.csv
 6. Rodar 06 → usuários criados sem senha
 7. Rodar 07 → triggers desativados
 8. Rodar 08 → dados importados
 9. Rodar 09 → triggers reativados
10. Rodar 10 → validação
11. Rodar 11 → Storage
12. Configurar variáveis na Vercel (Preview apenas)
13. Testes no Preview
14. Relatório para você → aprovação → só então produção
```

## 4. Triggers desativados durante a carga (somente no projeto NOVO)

Reescreveriam dados no INSERT:

- `set_org_id` — sobrescreveria `organization_id`
- `set_lancamento_numero` — regeraria a numeração das 159 OS
- `set_updated_at` / `update_updated_at_column` — perderia as datas originais
- `validar_vinculos_*`, `validar_item_produto`, `validar_movimentacao_estoque`, `validar_funcionario_usuario` — bloqueariam inserts fora de ordem

Reativados logo após a carga e validados.

## 5. Dados preservados como estão

`clientes` fica com 0 registros. `veiculos` e `lancamentos` mantêm `cliente_id` nulo onde já está nulo. Nada de limpeza, correção ou reorganização — o script de validação inclusive **espera** esses valores e acusaria erro se algo tivesse mudado.

## 6. Validação obrigatória (script 10)

- contagem de cada uma das 29 tabelas, comparada com a tabela acima
- todos os UUIDs de tabelas operacionais idênticos aos atuais
- zero órfãos em todas as FKs
- 12 organizações, 12 vínculos, cada dono na sua organização, role `owner` preservada
- `app_roles` com exatamente 1 `super_admin`, na sua conta
- numeração das OS (`lancamentos.numero`) sem alteração
- soma de `lancamentos.valor`, `desconto`, `valor_scanner` idêntica
- 12 assinaturas e 21 registros de histórico
- RLS ativa em todas as tabelas, mesma quantidade de policies por tabela
- isolamento: usuário da org A não alcança dados da org B por listagem, URL ou Server Function
- `can_access_org`, `has_permission`, `org_tem_recurso`, `current_org_id` respondendo igual
- Storage: bucket privado, policies presentes

## 7. Vercel (só depois da validação)

Públicas: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`

Servidor: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID`, `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_ENV`, `APP_URL`

A `SUPABASE_SERVICE_ROLE_KEY` nunca leva prefixo `VITE_` e existe apenas no ambiente de servidor. O código não muda: já lê `process.env` dentro dos handlers e `import.meta.env` no cliente.

Deploy **Preview** apenas. Webhook do Asaas segue apontado para o endereço atual durante todos os testes.

## 8. Testes no Preview

Login, recuperação de senha, definição de nova senha, super admin, owner, usuário comum, criação de conta, clientes, veículos, OS, financeiro, estoque, agenda, anexos, isolamento entre oficinas e fluxo Asaas.

## 9. Produção

Não nesta etapa. Ao final entrego o relatório com o resultado de cada item acima e a confirmação de que o Lovable Cloud continua intacto. O corte só acontece com sua aprovação explícita, em mensagem separada.

## Segurança no backend atual

Nenhum `DROP`, `TRUNCATE`, `DELETE`, `UPDATE`, alteração de UUID, de Auth, de usuários, de RLS ou de dados. O acesso que uso aqui é somente leitura e exportação. O Lovable Cloud permanece como cópia funcional de segurança.

## O que preciso de você para começar

Confirmar os 12 e-mails no `05-usuarios.csv` assim que eu gerar. É o único ponto em que dependo de informação que não consigo ler sozinho.
