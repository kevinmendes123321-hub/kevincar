# Plan: Performance Optimization for Settings and Dashboard

Diagnose and resolve the slowness in the Settings tab and overall application responsiveness by refactoring sequential data fetching and optimizing the access context logic.

## Analysis
- **`getContextoAcesso` bottleneck**: Current implementation executes multiple database operations (RPCs and SELECTs) sequentially.
- **Sequential waterfall**: In `/configuracoes`, multiple sub-components (`ExpedienteCard`, `AgendaConfigCard`, etc.) trigger separate fetches concurrently but potentially bottlenecking the server runtime.
- **Global AuthGate impact**: `useAcesso` is used globally, meaning its latency affects every route during initial hydration.

## Proposed Changes

### 1. Optimize Access Context (Server-side)
- Refactor `src/lib/assinaturas.functions.ts` to use `Promise.all` for independent checks.
- Parallelize:
  - `is_super_admin` RPC
  - `organization_members` query
  - `role_permissions` query
  - `subscriptions` query
  - `plan_features` query
- Ensure `sincronizar_vencimento_assinatura` RPC is handled efficiently without blocking the entire context.

### 2. Consolidate Settings Data (Frontend)
- Verify if sub-cards in `src/routes/configuracoes.tsx` can share data or if fetches can be initiated earlier.
- Adjust React Query `staleTime` and `gcTime` for static configurations like `expediente` and `agenda_config` to avoid unnecessary re-fetches.

### 3. Database Indexes
- Add missing indexes if found during audit (already partially done, but verify `organization_members(user_id)` and `role_permissions(role)`).

## Technical Details
- **File**: `src/lib/assinaturas.functions.ts`
  - Wrap independent Supabase calls in `Promise.all`.
- **File**: `src/routes/configuracoes.tsx`
  - Review component tree to ensure data isn't being requested multiple times at different levels.

## User Impact
- Faster loading for the Settings tab.
- Improved overall app snappiness, especially on first load or refresh.
- Reduced initial loading spinner duration.
