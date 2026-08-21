# Bloco 9.1 — Auditoria: funcionários com login + limites por plano

Somente auditoria. Nada foi alterado.

## 1. Já existe e será reaproveitado

- `organization_members` (owner, gerente, staff, mecanico, recepcao, financeiro) com regra de fato "1 usuário = 1 organização" (`current_org_id()` usa `LIMIT 1`).
- `funcionarios` com `user_id` opcional e trigger `validar_funcionario_usuario()`, que já bloqueia vincular usuário de outra oficina — base pronta do item 4/11.
- Permissões: `role_permissions` + `has_permission()`; `funcionarios.gerenciar` hoje pertence a owner e gerente.
- `useAcesso().pode()` e `RecursoGate` no frontend; `exigirRecurso()` no servidor (`src/lib/plano.server.ts`).
- Planos: `plan_tier`, `plan_features`, `plano_efetivo()` (teste válido = premium) e `org_tem_recurso()`.
- `src/lib/equipe.functions.ts` já usa `supabaseAdmin.auth.admin` para ler e-mail de membros — padrão de acesso admin já validado no servidor.
- `/mecanicos` (tela de equipe) e `FuncionarioFormDialog` com opção "com acesso".
- `/nova-senha` já faz `supabase.auth.updateUser({ password })` sobre a sessão vinda de um link de e-mail — serve como página de aceite do convite sem criar tela nova.
- `registrarOficina` mostra o padrão de criação de usuário + rollback (`deleteUser`) a ser copiado.

## 2. O que falta

- Server function de convite (nenhuma existe hoje).
- Contagem e validação de limite de usuários com login por plano (não existe nenhum limite hoje).
- Estado de convite pendente na tela de equipe.
- Remoção de acesso preservando o funcionário.
- Papéis selecionáveis no convite (hoje só é possível vincular a um membro que já existe).

## 3. Fluxo de convite recomendado

1. Owner/gerente abre "Dar acesso" no funcionário (existente) ou "Novo funcionário com acesso".
2. Frontend envia apenas nome, e-mail, papel, função, e opcionalmente `funcionario_id`. Nunca `organization_id`.
3. Server function `convidarFuncionario` (com `requireSupabaseAuth`):
   - deriva a organização de `organization_members` pelo `userId` autenticado;
   - `exigirRecurso(supabase, "equipe")` — plano precisa liberar o módulo;
   - checa `has_permission('funcionarios.gerenciar')`;
   - rejeita papel `owner` e qualquer papel fora da lista permitida;
   - conta os slots e valida o limite do plano efetivo;
   - resolve o e-mail no Auth (ver item 7 abaixo);
   - `supabaseAdmin.auth.admin.inviteUserByEmail(email, { redirectTo: <origem>/nova-senha, data: { organization_id, funcionario_id } })`;
   - insere `organization_members` (org derivada + papel) e cria/atualiza o `funcionarios.user_id`;
   - em caso de falha em qualquer etapa, desfaz o usuário recém-criado e o membership (mesmo padrão de `registrarOficina`).
4. Funcionário recebe o e-mail, abre o link, cai autenticado em `/nova-senha`, define a senha e entra já dentro da oficina correta (a organização vem do membership, não do link).

## 4. Limites por plano

- Básico 2 · Profissional 5 · Premium 10 — o proprietário conta; funcionário sem login não conta.
- Cálculo: `count(organization_members WHERE organization_id = org)`. Se o membership é criado junto ao convite, o convite pendente já ocupa slot automaticamente — sem estrutura extra.
- Guardar como constante em `src/lib/planos.ts` (`LIMITE_USUARIOS`), com a validação definitiva no servidor lendo `plano_efetivo(org)`.
- Concorrência: fazer a contagem e o insert do membership dentro de uma função de banco `security definer` com `pg_advisory_xact_lock(org)` — assim dois convites simultâneos no último slot não passam.

## 5. Banco

- Não é preciso tabela nova de convites: o membership criado no ato do convite já representa "pendente", e "aceito" é inferido por `auth.users.last_sign_in_at`/`email_confirmed_at` lido pelo servidor.
- Migration necessária apenas para: função `criar_membro_com_limite()` (lock + contagem + insert) e política de UPDATE/DELETE em `organization_members` para o dono da oficina (hoje só existe SELECT + super admin).
- Nenhuma coluna nova em `funcionarios`.

## 6. Auth

- `supabaseAdmin.auth.admin.inviteUserByEmail` — mais simples e seguro: cria o usuário, envia o e-mail e devolve o `user.id` na hora. `generateLink('invite')` só compensaria com e-mail próprio.
- `admin.listUsers`/`getUserById` para detectar e-mail já existente.
- Reenviar convite: `inviteUserByEmail` novamente (baixo custo). Cancelar: remover o membership e, se o usuário nunca fez login, `admin.deleteUser` (baixo/médio custo). Ambos cabem nesta versão.
- Necessário conferir se `/nova-senha` está nas redirect URLs permitidas do Auth.

## 7. E-mail já existente / funcionário sem login

- Usuário já é membro da mesma oficina: não convidar; apenas vincular `funcionarios.user_id` (reaproveitando o fluxo atual).
- Usuário pertence a outra oficina: bloquear com mensagem clara — preserva a regra 1 usuário = 1 organização (o trigger já reforça isso).
- Usuário existe no Auth mas sem membership: não recriar; criar o membership e enviar link de definição de senha (`generateLink('recovery')` ou convite novamente).
- Funcionário sem login ganhando acesso: sempre `UPDATE funcionarios SET user_id = ...` no registro existente. Nunca insert novo.

## 8. Downgrade acima do limite

Nada é apagado ou desativado automaticamente. Os acessos existentes continuam funcionando; o sistema apenas bloqueia novos convites e mostra na tela de equipe "X de Y acessos — acima do limite do plano", sugerindo remover acessos ou fazer upgrade. Upgrade libera na hora, pois o limite é lido do plano efetivo a cada chamada.

## 9. Arquivos que seriam tocados na implementação

- Novo: `src/lib/convites.functions.ts`, `src/components/dar-acesso-dialog.tsx`.
- Alterados: `src/lib/planos.ts` (limites), `src/lib/equipe.ts` (papéis convidáveis), `src/lib/equipe.functions.ts` (status do membro), `src/routes/mecanicos.tsx` (badges + menu de ações), 1 migration.

## 10. Testes previstos

Cobrem os 15 casos pedidos: limites 2/5/10, teste Premium = 10, convite pendente ocupando slot, dois convites concorrentes no último slot (bloqueio pelo lock), funcionário sem login virando com login sem duplicar, aceite do convite e definição de senha, entrada na oficina correta, bloqueio de usuário de outra oficina, bloqueio de quem não tem `funcionarios.gerenciar`, remoção de acesso preservando funcionário e OS, downgrade sem apagar, upgrade imediato e conferência no celular.

## 11. Complexidade

Média — concentrada na validação concorrente do limite e no tratamento dos casos de e-mail já existente.

## Riscos de segurança mapeados

Organização sempre derivada no servidor; papel validado contra lista fixa sem `owner`; limite validado no banco com lock; convite duplicado evitado pela unicidade do membership; e-mail de outra oficina bloqueado pelo trigger existente.

Aguardando sua autorização para implementar.
