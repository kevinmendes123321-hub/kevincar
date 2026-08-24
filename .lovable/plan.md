# Plano de Correção: Acesso à Página de Configurações

A página de configurações não está abrindo para usuários não-admin devido a políticas de RLS restritivas na tabela `organizations` e possivelmente falta de permissões explícitas no hook de acesso. Atualmente, a política de atualização exige a permissão `configuracoes.editar`, mas não há garantia de que todos os usuários tenham essa permissão ou que a consulta inicial de carregamento da organização no dashboard/configurações esteja lidando corretamente com usuários que possuem apenas acesso de leitura.

## Alterações Propostas

### 1. Banco de Dados (RLS)
- Ajustar a política `oficina atualiza propria org` para garantir que o dono da organização sempre consiga editar, mesmo sem permissão explícita na tabela de permissões (caso o papel seja 'owner' ou similar).
- Verificar se a política `org visivel para membros e admin` está funcionando para todos os membros ativos.

### 2. Frontend - Hook de Acesso (`src/hooks/use-acesso.ts`)
- Adicionar logs de depuração (debug) temporários para identificar por que o contexto de acesso pode estar vindo vazio ou bloqueado para usuários comuns.
- Garantir que a função `pode` retorne `true` corretamente para permissões básicas se o usuário for o dono da organização.

### 3. Frontend - Componente de Configurações (`src/routes/configuracoes.tsx`)
- Adicionar um `AuthGate` ou verificação de permissão explícita no topo da página.
- Se o carregamento da organização falhar (`useOrganizacao`), exibir uma mensagem de erro amigável em vez de travar a tela.

### 4. Barra Lateral (`src/components/app-sidebar.tsx`)
- Verificar se o link de "Configurações" está sendo ocultado ou desabilitado para usuários comuns devido ao cálculo de `travado` no menu.

## Detalhes Técnicos
- A função SQL `can_access_org(id)` depende de `current_org_id()`, que por sua vez busca o primeiro registro ativo em `organization_members`. Se um usuário tiver múltiplos vínculos ou se o vínculo estiver inconsistente, o RLS falhará.
- O componente `ConfiguracoesPage` não possui um tratamento de erro caso `useOrganizacao` (usado no `MetaMensalCard`) falhe por falta de permissão SELECT, o que pode causar um "crash" visual ou loop de carregamento.

---
*Nada foi alterado ainda. Este plano aguarda aprovação.*
