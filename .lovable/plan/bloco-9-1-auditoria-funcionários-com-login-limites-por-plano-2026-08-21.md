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
- Controle explícito de estado do convite (pendente/aceito/cancelado/expirado).
- Contagem e validação de limite de usuários com login por plano (não existe nenhum limite hoje).
- Acesso ativo/suspenso por membro, para tratar downgrade sem apagar dados.
- Remoção de acesso preservando o funcionário.
- Papéis selecionáveis no convite (hoje só é possível vincular a um membro que já existe).

## 3. Fluxo de convite recomendado

1. Owner/gerente abre "Dar acesso" no funcionário (existente) ou "Novo funcionário com acesso".
2. Frontend envia apenas nome, e-mail, papel, função, e opcionalmente `funcionario_id`. Nunca `organization_id`.
3. Server function `convidarFuncionario` (com `requireSupabaseAuth`):
   - deriva a organização de `organization_members` pelo `userId` autenticado;
   - `exigirRecurso(supabase, "equipe")`;
   - checa `has_permission('funcionarios.gerenciar')`;
   - rejeita papel `owner` e qualquer papel fora da lista permitida;
   - reserva um slot no banco (contagem + lock, ver item 4) e grava o convite como `pendente`;
   - resolve o e-mail no Auth (ver item 7);
   - `supabaseAdmin.auth.admin.inviteUserByEmail(email, { redirectTo: <origem>/nova-senha, data: { organization_id, convite_id } })`;
   - cria `organization_members` (org derivada, papel escolhido, `ativo = true`) e preenche `funcionarios.user_id`;
   - em qualquer falha, desfaz usuário recém-criado, membership e convite (padrão de `registrarOficina`).
4. Funcionário abre o link, cai autenticado em `/nova-senha`, define a senha; o convite passa a `aceito` (marcado pelo servidor no primeiro acesso válido). A organização vem do membership, nunca do link.

## 4. Limites por plano

- Básico 2 · Profissional 5 · Premium/Teste Premium 10. O owner conta; funcionário sem login não conta; convite pendente conta.
- Constantes em `src/lib/planos.ts` (`LIMITE_USUARIOS`), mas a decisão final é sempre do servidor, lendo `plano_efetivo(org)`.
- Fórmula de ocupação: membros com `ativo = true` + convites com status `pendente` ainda não expirados.
- Concorrência: função de banco `security definer` com `pg_advisory_xact_lock(organization_id)` que, na mesma transação, conta a ocupação, valida contra o limite e grava convite + membership. Dois convites simultâneos no último slot: o segundo falha com mensagem de limite atingido.

## 5. Banco

Precisa de migration. Três mudanças mínimas:

1. Tabela `public.convites_acesso` — auditoria concluiu que o Auth **não** distingue os estados com segurança: `email_confirmed_at` e `last_sign_in_at` são atributos globais do usuário (um e-mail que já existia no Auth aparece como "confirmado" sem nunca ter aceitado este convite), não guardam quem convidou, para qual organização, com qual papel, nem cancelamento. Estrutura mínima:
   `id, organization_id, email, role, funcionario_id, status ('pendente'|'aceito'|'cancelado'|'expirado'), convidado_por, user_id, created_at, expira_em, aceito_em`, único parcial por `(organization_id, lower(email))` enquanto `status = 'pendente'`. RLS por `can_access_org` + escrita só via server function.
2. `organization_members.ativo boolean not null default true` — bloqueia acesso excedente sem apagar nada (item 8). `can_access_org()`/`current_org_id()` passam a exigir `ativo`.
3. Funções `criar_convite_com_limite()` e `reativar_acesso_com_limite()` (`security definer` + advisory lock), mais políticas de UPDATE/DELETE em `organization_members` para quem tem `funcionarios.gerenciar` na própria oficina (hoje só existe SELECT + super admin).

Nenhuma coluna nova em `funcionarios`.

## 6. Auth

- `supabaseAdmin.auth.admin.inviteUserByEmail` — mais simples e seguro: cria o usuário, envia o e-mail e devolve o `user.id`. `generateLink('invite')` só compensaria com envio de e-mail próprio.
- `admin.listUsers`/`getUserById` para detectar e-mail já existente.
- Reenviar convite: novo `inviteUserByEmail` sobre o mesmo registro pendente (custo baixo). Cancelar: `status = 'cancelado'`, membership removida e, se o usuário nunca fez login, `admin.deleteUser` (custo baixo/médio). Ambos cabem nesta versão.
- Conferir `/nova-senha` nas redirect URLs permitidas do Auth.

## 7. E-mail já existente / funcionário sem login

- Já é membro ativo da mesma oficina: não convidar; apenas vincular `funcionarios.user_id`.
- Pertence a outra oficina: bloquear com mensagem clara — mantém 1 usuário = 1 organização (o trigger já reforça).
- Existe no Auth mas sem membership: não recriar usuário; criar convite + membership e enviar link de definição de senha.
- Funcionário sem login ganhando acesso: sempre `UPDATE funcionarios SET user_id = ...` no registro existente, nunca insert novo.

## 8. Downgrade com usuários acima do limite

Regra: o excedente é **suspenso**, nunca apagado, e a escolha é do proprietário.

- Nada é desativado automaticamente e nada é apagado: usuários, funcionários, vínculos, OS e histórico permanecem.
- Enquanto `ativos > limite do plano`, a oficina entra em estado "acessos acima do limite": novos convites e reativações ficam bloqueados, e o app exibe um aviso persistente pedindo que o proprietário escolha quais acessos manter.
- Enquanto essa escolha não é feita, apenas o owner (sempre preservado e contando no limite) mantém login normal; os demais membros veem uma tela informando que o acesso está suspenso até o proprietário ajustar o plano ou os acessos. Isso impede usar 10 acessos Premium indefinidamente pagando Básico, sem excluir ninguém.
- O proprietário marca os acessos que permanecem ativos (`ativo = true`) até chegar ao limite; os demais ficam `ativo = false`. Reativar depois passa pela mesma validação de limite.
- Upgrade libera na hora: o limite é lido do plano efetivo a cada chamada, e o proprietário reativa quem quiser dentro do novo limite, sem migration ou trabalho manual.
- Implementação: a suspensão é aplicada no servidor (`can_access_org` exige `ativo`), não no frontend — chamar a API direto não contorna.

## 9. Arquivos que seriam tocados na implementação

- Novo: `src/lib/convites.functions.ts`, `src/components/dar-acesso-dialog.tsx`, `src/components/acessos-acima-limite.tsx`.
- Alterados: `src/lib/planos.ts` (limites), `src/lib/equipe.ts` (papéis convidáveis), `src/lib/equipe.functions.ts` (status do membro/convite), `src/routes/mecanicos.tsx` (badges + menu de ações), `src/hooks/use-acesso` / contexto (estado de acesso suspenso), 1 migration.

## 10. Testes previstos

Os 15 casos pedidos, incluindo: limites 2/5/10, teste Premium = 10, convite pendente ocupando slot, dois convites concorrentes no último slot, funcionário sem login virando com login sem duplicar, aceite e definição de senha, entrada na oficina correta, bloqueio de usuário de outra oficina, bloqueio de quem não tem `funcionarios.gerenciar`, remover acesso preservando funcionário e OS, downgrade acima do limite (nada apagado, excedente suspenso, owner preservado, escolha do proprietário), reativação bloqueada acima do limite, upgrade liberando na hora e verificação no celular.

## 11. Complexidade

Média — concentrada na validação concorrente do limite, no estado de convites e no fluxo de suspensão por downgrade.

## Riscos de segurança mapeados

Organização sempre derivada no servidor; papel validado contra lista fixa sem `owner`; limite validado no banco com lock; convite duplicado evitado por índice único parcial; e-mail de outra oficina bloqueado pelo trigger existente; acesso suspenso aplicado no próprio `can_access_org`.

Aguardando sua autorização para implementar.
