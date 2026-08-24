# Plano de Remoção do Módulo de Emergências

Remoção completa da interface e dos fluxos do módulo de Emergências, visando simplificar o sistema e melhorar a performance da página de Configurações.

## Diagnóstico de Dependências

O módulo de Emergências compartilha a infraestrutura de Storage (`emergencia` bucket) com o recurso de Anexos da OS. Portanto, a remoção será focada na interface e lógica de negócio, preservando a estrutura de dados compartilhada.

### Estruturas que serão afetadas:
- **Storage:** O bucket `emergencia` será mantido pois é usado por `src/lib/os-anexos.functions.ts`.
- **Banco de Dados:** As tabelas `chamados_emergencia` e `emergencia_config` serão preservadas no banco (conforme instrução), mas ficarão órfãs na interface.
- **Configurações:** A aba "Emergência" e suas consultas serão removidas, o que deve impactar positivamente a velocidade de carregamento da página de Configurações para contas comuns.

## Ações Propostas

### 1. Remoção da Interface (Frontend)
- **Menu Lateral:** Remover a rota `/emergencia` (se existisse) e qualquer item relacionado em `src/components/app-sidebar.tsx`.
- **Botão de Chamados:** Remover o `EmergenciasButton` do cabeçalho em `src/routes/__root.tsx`.
- **Página de Configurações:** 
    - Remover a aba `emergencia` do componente `Tabs`.
    - Remover a chamada ao `useQuery` com a chave `emergencia-config`.
    - Remover a lógica de `salvarConfig` e `getConfigAdmin`.
- **Dashboard:** Remover indicadores de emergência se presentes (verificado que não estão nos KPIs principais).
- **Rotas Públicas:** Desativar o acesso às rotas `/emergencia/*` e `/emergencias` em `src/routes/__root.tsx`.

### 2. Desativação de Fluxos e Funções
- **Remover Arquivos:** Deletar `src/routes/emergencia.*.tsx`, `src/routes/emergencias.tsx`, `src/components/emergencias-button.tsx`, `src/lib/emergencia.functions.ts` e `src/lib/emergencia.server.ts`.
- **Limpeza de Planos:** Remover referências a "emergência" em `src/lib/planos.ts` (não encontrado como recurso bloqueável, mas verificado).

### 3. Segurança e Performance
- Revogar acesso de anon/authenticated aos server functions de emergência via remoção física dos arquivos.
- Eliminar o carregamento bloqueante de `emergencia_config` na página de configurações.

## Detalhes Técnicos
- **Arquivos a serem excluídos:** 
  - `src/routes/emergencias.tsx`
  - `src/routes/emergencia.index.tsx`
  - `src/routes/emergencia.$token.tsx`
  - `src/components/emergencias-button.tsx`
  - `src/lib/emergencia.functions.ts`
  - `src/lib/emergencia.server.ts`
- **Arquivos a serem editados:**
  - `src/routes/__root.tsx`
  - `src/routes/configuracoes.tsx`
  - `src/components/app-sidebar.tsx`
