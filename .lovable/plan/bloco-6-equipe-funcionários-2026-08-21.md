# Bloco 6 — Equipe / Funcionários

Verificação feita agora no projeto e no banco. Nada foi alterado.

## JÁ EXISTE E SERÁ REAPROVEITADO

- `organization_members` — hoje é a tabela de **acesso ao sistema**: `user_id` é `NOT NULL` e tem índice **UNIQUE** (um usuário = uma oficina), sem FK para usuários por ser tabela do Auth. Só existem registros `owner` (7, um por oficina). Ela é a fonte de verdade de login/papel e continua sendo.
- `role_permissions` + `has_permission()` — permissões já criadas na Etapa 1, incluindo `funcionarios.gerenciar` (já concedida a `owner` e `gerente`). Nada novo de permissão é necessário.
- `app_roles` / `is_super_admin()` — mantidos como estão.
- `useAcesso()` (`src/hooks/use-acesso.ts`) — já expõe `papel`, `permissoes` e `pode()`; será usado para liberar as ações da página.
- `configSegmento()` (`src/lib/segmento-item.ts`) e `tipo_negocio` da organização — já usados para rótulos por segmento; serão estendidos com o rótulo de equipe.
- Rota `/mecanicos` — hoje é só o placeholder `EmBreve`; será reaproveitada (nenhuma rota nova).
- Padrão de RLS `can_access_org(organization_id)` + trigger `set_org_id()` — reaproveitados sem alteração.

## ALTERAÇÕES NECESSÁRIAS

**Funcionário sem login não cabe em `organization_members`**: `user_id` é obrigatório e único, e `current_org_id()` depende disso. Tornar a coluna nullable quebraria essas garantias de autenticação/multi-tenant.

Solução mínima e sem duplicidade de usuários:

- Nova tabela `funcionarios` = **equipe operacional** (quem executa serviço), com `user_id` **opcional** apontando para o membro que tem login.
- `organization_members` continua sendo a única fonte de **acesso** (papel/permissões). Nada de usuário é duplicado: o funcionário com login guarda apenas a referência.
- "Papel de acesso" (`organization_members.role`) e "função profissional" (`funcionarios.funcao`, texto livre com sugestões por segmento) ficam separados, como pedido.

## BANCO — 1 migration

Tabela nova `public.funcionarios`:

- `id uuid pk`, `organization_id uuid not null` (trigger `set_org_id`), `nome text not null`, `funcao text`, `telefone text`, `email text`, `ativo boolean not null default true`, `user_id uuid null` (membro com login), `created_at`, `updated_at` (trigger `set_updated_at`).
- Índice único parcial de `(organization_id, user_id)` quando `user_id` não é nulo, para não haver dois funcionários para o mesmo login.
- Trigger nova `validar_funcionario_usuario`: quando `user_id` estiver preenchido, o banco exige que esse usuário tenha registro em `organization_members` da **mesma** `organization_id`. Bloqueia vincular usuário de outra oficina e bloqueia UUID inventado; o índice único continua como proteção adicional.
- GRANTs para `authenticated` e `service_role`; RLS habilitada com `can_access_org(organization_id)`.

Coluna nova em `public.lancamentos` (hoje **não existe** nada de responsável):

- `responsavel_id uuid null references public.funcionarios(id) on delete set null` — opcional; OS antigas ficam NULL.
- Trigger de validação já existente (`validar_vinculos_lancamento`) será estendido para exigir que o funcionário seja da mesma oficina, no mesmo padrão de cliente/veículo — o backend não confia no ID vindo do frontend.

Uma única migration. Nenhuma mudança em autenticação, papéis, permissões ou RLS existentes.

## ACESSO AO SISTEMA (ajuste 2)

Verificação feita: **não existe fluxo de convite de membro** no projeto — `organization_members` só recebe registro no onboarding do dono. Portanto, nesta etapa:

- O formulário separa claramente "Funcionário sem acesso ao sistema" e "Funcionário com acesso ao sistema".
- Em "com acesso", o administrador **só pode escolher, numa lista, um membro que já existe** em `organization_members` da própria oficina (mostrando o papel de acesso dele). Não há campo de UUID, não há criação de senha e nenhum sistema de login novo.
- Como o convite ainda não existe, isso fica registrado como pendência no relatório final: para um funcionário novo ganhar login, ainda é preciso criar o convite/membro (bloco futuro). Nenhuma solução insegura será inventada.


## ARQUIVOS

Criados:
- `src/lib/equipe.ts` — rótulo por segmento (Mecânicos / Técnicos / Equipe) e funções profissionais sugeridas.
- `src/lib/equipe.functions.ts` — leitura/gravação de funcionários e vínculo com membros (server functions autenticadas).
- `src/components/funcionario-form.tsx` — modal/drawer de cadastro e edição.

Alterados:
- `src/routes/mecanicos.tsx` — deixa de ser placeholder e vira a lista da equipe (cards no celular).
- `src/routes/ordens.tsx` — seletor "Responsável" no formulário da OS e exibição na lista/detalhe.
- `src/components/app-sidebar.tsx` — apenas o rótulo do item do menu por segmento.

## PÁGINA /mecanicos

Lista em cards com nome, função, telefone, status, se tem acesso ao sistema e a quantidade de OS atribuídas no período. Ações: novo, editar, inativar, reativar e, quando o funcionário tem login, ver o papel de acesso dele. Sem dashboard de produtividade.

## PRODUTIVIDADE (sem tabela nova)

Derivada de `lancamentos.responsavel_id`, respeitando o mesmo filtro de status de receita do Bloco 5: número de OS, faturamento associado e OS finalizadas/entregues no período selecionado. Nenhum registro estatístico é gravado.

## FUNCIONÁRIO INATIVO

Sai dos seletores de novas OS, mas continua sendo exibido nas OS antigas (o registro nunca é apagado e nada relacionado é removido).

## COMISSÃO (só análise, sem implementar)

A estrutura já ficaria preparada: bastaria, no futuro, duas colunas em `funcionarios` (`comissao_tipo`, `comissao_valor`) e o cálculo derivado dos itens da OS por responsável. Nenhuma migration por causa disso agora.

## TESTES

Cadastrar funcionário com login; cadastrar funcionário sem login; editar; inativar; reativar; selecionar responsável na OS; funcionário inativo não aparece em nova OS; OS antiga continua mostrando responsável inativo; tentativa de usar funcionário de outra oficina é bloqueada no banco; isolamento entre oficinas; layout no celular; permissões (`funcionarios.gerenciar`) continuam valendo; OS e dados antigos intactos.

## CUSTO DE ALTERAÇÃO

Médio.
