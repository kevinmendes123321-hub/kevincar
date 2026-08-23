# Migração completa do banco antigo para o banco novo

Objetivo: levar 100% dos dados do banco atual (o que a Lovable usa hoje) para o projeto Supabase novo, sem perder nada.

## Resposta curta: tem risco, mas é controlável

O risco real não é "sumir dado" — é **quebrar o vínculo entre dados e logins**. Nada é apagado do banco antigo em nenhum momento do processo; ele continua intacto como cópia de segurança.

## Onde estão os riscos (verificado no banco atual)

1. **Usuários de login (o maior risco).** As tabelas `organization_members`, `funcionarios`, `app_roles`, `subscription_history` guardam o `user_id` dos logins. Esses IDs vivem na área de autenticação, que não é copiada junto com as tabelas. Se os usuários forem recriados no banco novo com IDs diferentes, os dados existem mas **ninguém consegue enxergá-los** (é exatamente o sintoma do login duplicado que já apareceu). Solução: recriar os usuários no banco novo **com o mesmo ID** do banco antigo.
2. **Arquivos (fotos de OS, comprovantes).** Ficam no Storage, não no banco. Hoje `os_anexos` está vazia e não há chamados de emergência, então esse risco está praticamente zerado — mas os buckets precisam ser recriados.
3. **Ordem de inserção.** Existem chaves estrangeiras entre 29 tabelas (ex.: `lancamento_itens` depende de `lancamentos`, que depende de `organizations`). Inserir fora de ordem gera erro. Solução: inserir na ordem de dependência, com triggers de validação temporariamente desativados.
4. **Numeração das OS.** `lancamentos.numero` é gerado por trigger; se a trigger rodar na importação, os números mudam. Solução: importar com trigger desligada, preservando os números originais.
5. **Segurança (RLS/GRANTs).** Se as políticas não forem recriadas antes dos dados, o app abre "vazio" mesmo com tudo lá dentro.
6. **Janela de escrita dupla.** Se alguém usar o sistema durante a cópia, o que for criado no antigo depois do export se perde. Solução: fazer a migração em horário sem uso.

Volume atual (pequeno, o que facilita muito): 159 ordens de serviço, 12 organizações, 12 membros, 17 veículos, 18 serviços, 1 cliente, além das tabelas de configuração. Total abaixo de 400 linhas.

## Como faremos (etapas)

1. **Congelar** — combinar um horário sem uso do sistema.
2. **Espelhar a estrutura** — aplicar no banco novo, na ordem correta: tipos (enums), tabelas, funções, triggers, GRANTs e políticas RLS, idênticos ao banco atual.
3. **Recriar os logins com o mesmo ID** — listar os usuários do banco antigo e criá-los no novo preservando `id` e e-mail, com "Auto Confirm" marcado. Senhas não são transportáveis: cada usuário define uma nova senha pelo "esqueci minha senha".
4. **Exportar dados** — gerar um arquivo `.sql` com todos os registros das 29 tabelas, na ordem de dependência.
5. **Importar com proteções desligadas** — sessão com triggers/validações suspensas, importação dentro de uma transação única (se qualquer coisa falhar, nada entra pela metade), e reativação ao final.
6. **Recriar buckets de Storage** e copiar arquivos, se houver.
7. **Conferência linha a linha** — comparar a contagem de cada tabela nos dois bancos e conferir na tela: total de OS, faturamento do mês, clientes, planos ativos.
8. **Trocar as chaves** — só depois da conferência OK, atualizar as variáveis na Vercel (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) e apontar a Lovable para o banco novo.
9. **Reapontar o webhook do Asaas** para o domínio final e testar um pagamento.
10. **Manter o banco antigo intacto por 30 dias** como plano de retorno.

## Plano de retorno

Se algo der errado, basta voltar as chaves antigas na Vercel: o banco antigo continua completo e funcionando. Nenhuma etapa apaga dados de lá.

## Detalhes técnicos

- Export por `COPY ... TO STDOUT` / `INSERT` explícito por tabela, com colunas nomeadas (evita quebra se a ordem de colunas divergir).
- `SET session_replication_role = replica` durante a importação para não disparar triggers como `set_lancamento_numero`, `set_org_id` e as `validar_*`.
- Sequências: não há colunas `serial` — `numero` é calculado por trigger, então basta importar o valor original.
- Enums a recriar antes das tabelas: `app_role`, `org_member_role`, `plan_tier`, `subscription_status`.
- Funções `security definer` (34 no total, incluindo `has_permission`, `org_tem_recurso`, `reconciliar_estoque_os`, `agendar_horario`) precisam existir antes das políticas que as usam.
- Tabelas sem dados hoje (agendamentos, despesas, os_anexos, estoque_movimentacoes, chamados_emergencia, convites_acesso, push_subscriptions, servicos_veiculo, expediente, agenda_config) exigem apenas estrutura.
- `verificacao_rate_limit` é transitória: pode ser recriada vazia.
