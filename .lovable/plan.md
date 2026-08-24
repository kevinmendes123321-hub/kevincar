# Plano de Otimização da Página de Configurações

Investigação e correção da lentidão na página de Configurações para usuários comuns (oficinas), garantindo carregamento rápido e experiência fluida.

## Diagnóstico Identificado

A lentidão é causada por um carregamento sequencial e bloqueante de múltiplos dados:
1.  **Bloqueio de Renderização:** O componente `ConfiguracoesPage` retorna um loader centralizado enquanto `getConfigAdmin` (emergência) não termina, impedindo a visualização da estrutura da página.
2.  **Consultas Sequenciais no Servidor:** O `getContextoAcesso` executa verificações de SuperAdmin, sincronização de vencimento e busca de permissões que, para usuários comuns, podem ter latência acumulada no Supabase.
3.  **Múltiplas Queries Independentes:** O frontend dispara `emergencia-config`, `contexto-acesso`, `organizacao-atual`, `expediente`, `agenda-config` e `whatsapp-templates` separadamente. Se uma for lenta, a página inteira parece "travada" ou carregando em partes desordenadas.
4.  **Processamento Pesado em Loops:** O `listarChamados` (chamado indiretamente por outras rotas, mas que compartilha infra) possui um `Promise.all` com `signedUrl` dentro de um `map`, o que é um antipadrão de performance.

## Ações Propostas

### 1. Eliminação de Bloqueio de UI (Frontend)
- Remover o `if (isLoading || !form)` bloqueante no topo de `ConfiguracoesPage`.
- Substituir o loader de página inteira por Skeletons específicos em cada Card (`ExpedienteCard`, `AgendaConfigCard`, etc.).
- Permitir que a estrutura de Tabs e o Header apareçam instantaneamente.

### 2. Otimização de Funções de Servidor (Backend)
- Refatorar `getContextoAcesso` em `src/lib/assinaturas.functions.ts` para paralelizar ainda mais as chamadas e remover a dependência sequencial de `sincronizar_vencimento_assinatura` quando não for estritamente necessário para a renderização inicial.
- Otimizar `listarChamados` para evitar chamadas individuais de `createSignedUrl` em loop (usar cache ou URLs públicas quando possível, ou processamento em lote).

### 3. Melhoria na Estratégia de Cache (Frontend)
- Ajustar `staleTime` e `gcTime` das consultas de configuração para evitar refetches agressivos ao navegar entre abas.
- Unificar o estado inicial do formulário para evitar múltiplos re-renders durante o hydration.

### 4. Paralelização de Consultas de Organização
- Agrupar buscas de dados da organização em uma única query ou paralelizar explicitamente no loader da rota.

## Detalhes Técnicos
- **Arquivos afetados:** `src/routes/configuracoes.tsx`, `src/lib/assinaturas.functions.ts`, `src/lib/emergencia.functions.ts`.
- **Segurança:** As políticas de RLS do Supabase e o `requireSupabaseAuth` nos server functions serão mantidos intactos.
- **UX:** Implementação de Skeletons seguindo o padrão já adotado no Dashboard principal.
