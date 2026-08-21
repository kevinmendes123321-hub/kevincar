# Bloco 9 — Planos, Recursos e Acesso (Auditoria)

Nada foi alterado. Relatório do que existe hoje, verificado em código e banco.

## 1. Já existe e funciona

- Enum `plan_tier` (basico, profissional, premium) e `subscription_status` (teste, ativa, vencida, suspensa, cancelada).
- Tabelas `subscriptions` (1 por oficina: plano, status, valor_mensal, data_vencimento, proxima_cobranca, teste_fim), `subscription_history`, `plan_features`, `role_permissions`, `organization_members`, `app_roles` + `is_super_admin()`.
- `getContextoAcesso` (server function autenticada) devolve: isSuperAdmin, organization_id, papel, permissoes, assinatura, recursos (features do plano), dias_teste, bloqueado, motivo_bloqueio.
- `useAcesso()` já expõe `temRecurso(feature)` e `pode(permissao)` — a combinação plano+permissão pedida no item 15 já é possível hoje, sem mudança estrutural.
- Bloqueio por status: `AuthGate` → `AssinaturaGate` bloqueia a aplicação inteira quando status é vencida/suspensa/cancelada ou teste expirado, com tela de bloqueio e faixa de dias restantes. Super admin nunca é bloqueado.
- Painel `/assinantes` (super admin): listar oficinas, criar oficina+assinatura, editar plano/status/valor/vencimento/próxima cobrança/teste_fim, detalhar com histórico e contagem de usuários. Todas as funções validam `is_super_admin` no servidor.
- RLS multi-tenant por `can_access_org` / `current_org_id` em todas as tabelas de dados.
- `plan_features` já povoada:
  - basico: clientes, ordens, veiculos
  - profissional: + relatorios, leitura_placa
  - premium: + emergencia

## 2. Existe parcialmente

- **`temRecurso()` nunca é usado.** Zero telas consomem. Só `pode()` é usado, e apenas em `/mecanicos` (`funcionarios.gerenciar`). Ou seja: a matriz de features existe no banco mas não bloqueia nada hoje.
- **Menu**: `app-sidebar.tsx` renderiza listas fixas (`operacao`, `gestaoBase`), sem qualquer filtro por plano/permissão. Suporta cadeado com pouca alteração (basta acrescentar `feature`/`permissao` por item e trocar o `Link` por botão quando bloqueado).
- **Ações de plano no painel**: alterar plano/status já cobre ativar, suspender, cancelar e renovar (via data_vencimento/proxima_cobranca), mas não há botões de ação rápida com esses nomes nem renovação automática por período.
- **Propagação após mudar plano**: `useAcesso` usa `queryKey: ["contexto-acesso"]` com `staleTime: 60s`. O admin muda o plano em outra conta; a oficina só vê o novo plano no próximo refetch (troca de aba/refresh ou até 60s). Não há realtime nem invalidação cruzada. Aceitável, mas vale reduzir staleTime e invalidar `contexto-acesso` após ações do próprio usuário.
- **Limite de usuários**: `detalharAssinante` já conta membros da org, mas não existe coluna de limite nem validação. Aplicável com baixo esforço no fluxo de convite (que ainda não existe).
- **Teste grátis**: `DIAS_TESTE = 3`, criado sempre como `plano: "basico"`, `status: "teste"`. Ao vencer, bloqueio total da aplicação. Hoje o teste NÃO experimenta recursos profissionais.

## 3. Não existe

- Gate de rota por feature (digitar `/estoque` funciona em qualquer plano).
- Gate de plano em server functions (estoque, anexos, portal, financeiro, funcionários não checam plano — só auth e RLS).
- Cadeados/upsell no menu e tela "Recurso disponível no plano Profissional".
- Feature keys para: equipe, portal_cliente, anexos_os, estoque, financeiro_avancado, relatorios_avancados, agenda, ia_tecnica.
- Coluna/limite de usuários por plano.
- Fluxo de convite de funcionário com login.
- Diferença real entre profissional e premium (premium hoje só ganha `emergencia`).

## 4. Matriz recomendada

| Recurso | Básico | Profissional | Premium |
|---|---|---|---|
| Dashboard básico, Clientes, Veículos/Itens, Catálogo, OS, numeração, orçamento, aprovação interna, impressão, recibo, WhatsApp básico, históricos, financeiro básico (faturado/recebido/pendente), OS ilimitadas | sim | sim | sim |
| Equipe/Funcionários + responsável na OS (`equipe`) | não | sim | sim |
| Portal público + link + aprovação pelo cliente (`portal_cliente`) | não | sim | sim |
| Fotos/anexos na OS (`anexos_os`) | não | sim | sim |
| Estoque/produtos/movimentações (`estoque`) | não | sim | sim |
| Despesas, resultado estimado, ticket médio, devedores, fechamento, meta, comparação, rankings, dashboard avançado (`financeiro_avancado`) | não | sim | sim |
| Leitura de placa por IA (`leitura_placa`) | não | sim | sim |
| Agenda (quando existir) (`agenda`) | não | sim | sim |
| Relatórios avançados/exportação (`relatorios_avancados`) | não | não | sim |
| Múltiplos usuários com login | 2 | 5 | 10 |
| IA de diagnóstico / códigos de falha / análise do negócio (`ia_tecnica`) | não | não | sim (futuro) |
| Comissões, recursos futuros | não | não | sim (futuro) |

Sim: a matriz é implementável apenas cadastrando linhas em `plan_features` e aplicando gates. Nenhuma mudança de arquitetura.

## 5. Feature keys recomendadas

Manter: `clientes`, `ordens`, `veiculos`, `leitura_placa`, `emergencia`.
Aposentar como gate real: `relatorios` (virar `financeiro_avancado`, mantendo a linha para compatibilidade).
Criar: `equipe`, `portal_cliente`, `anexos_os`, `estoque`, `financeiro_avancado`, `relatorios_avancados`, `agenda`, `ia_tecnica`.

Total: 9 chaves bloqueáveis — sem feature por botão.

## 6. Onde aplicar gates

- **Frontend (UX/venda)**: sidebar com cadeado + diálogo de upgrade; ocultar abas/cards de recursos bloqueados dentro de telas mistas (ex.: aba de anexos e seletor de produto na OS).
- **Rota**: um componente `RecursoGate` (ou `beforeLoad`) por rota bloqueável — `/estoque`, `/mecanicos`, `/relatorios` (parte avançada), `/agenda` — mostrando a tela de upgrade em vez do conteúdo.
- **Server function (obrigatório, é o gate que vale)**: middleware/helper `exigirRecurso(feature)` reaproveitando a mesma consulta de `getContextoAcesso`, aplicado em estoque, anexos da OS, portal (geração/revogação de link), despesas/metas, funcionários e leitura de placa. Deve checar plano **e** status da assinatura ativa.
- **Banco**: RLS continua sendo isolamento por organização; não recomendo codificar plano em política RLS (rígido demais e difícil de manter). Regras de plano ficam no server function; RLS garante multi-tenant.

## 7. Downgrade / Upgrade

A arquitetura já suporta perfeitamente: nada é apagado, o plano só filtra a leitura de `plan_features`. Downgrade = os dados de estoque/anexos/funcionários continuam no banco, apenas as telas e as server functions passam a recusar. Upgrade = features voltam a aparecer no próximo carregamento de `contexto-acesso`. Regra a garantir: gates de escrita bloqueiam, mas nenhuma rotina de limpeza pode ser disparada por downgrade.

## 8. Funcionários com login (convite)

Recomendação: o proprietário informa nome, e-mail e papel; o servidor (super-admin client) usa `auth.admin.inviteUserByEmail` ou `generateLink('invite')`, cria o vínculo em `organization_members` com a org do convidante e liga o `funcionarios.user_id`. O funcionário define a própria senha pelo link — o admin nunca cria senha. Como o vínculo já vem pronto, ele não consegue criar outra oficina. Validação do limite de usuários do plano acontece nesse mesmo ponto. É um bom momento para fazer isso junto do Bloco 9, pois limite de usuários e convite são a mesma tela.

## 9. Banco

- Migration necessária: sim, mas leve — apenas `INSERT` das novas linhas em `plan_features` (3 planos × novas features) e opcionalmente `plan_limits` (ou coluna `max_usuarios` em `plan_features`/tabela nova) para o limite de logins.
- Nenhuma tabela de dados nova, nenhuma coluna em tabelas existentes de negócio, nenhum dado destruído.

## 10. Arquivos impactados (na implementação futura)

Criar: `src/lib/planos.ts` (catálogo de features/labels/plano mínimo), `src/lib/plano-guard.server.ts` (`exigirRecurso`), `src/components/recurso-gate.tsx`, `src/components/upgrade-dialog.tsx`.
Alterar: `src/components/app-sidebar.tsx`, `src/hooks/use-acesso.ts` (helper `recursoBloqueado`/plano mínimo), `src/routes/estoque.tsx`, `mecanicos.tsx`, `relatorios.tsx`, `agenda.tsx`, `ordens.tsx` (anexos, produto, portal, responsável), `src/routes/assinantes.tsx` (limite/ações rápidas), `src/lib/estoque.functions.ts`, `os-anexos.functions.ts`, `portal.functions.ts`, `financeiro`/despesas e `funcionarios` functions.

## 11. Testes previstos

Cobrem exatamente a lista pedida: acesso básico permitido; básico bloqueado em estoque (menu, URL direta e server function); profissional em estoque e portal; premium completo; downgrade sem perda de dados e upgrade restaurando; funcionário sem permissão bloqueado mesmo com plano correto; assinatura suspensa bloqueando; teste grátis; isolamento entre oficinas; mudança de plano no painel refletida após invalidação; menu mobile com cadeados.

## 12. Complexidade

**Média.** Não há reescrita: a base (planos, features, contexto, permissões, painel) já existe e funciona. O trabalho é cadastrar features, criar 4 arquivos pequenos e aplicar gates em ~12 arquivos. O único ponto de complexidade real é o convite de funcionário com login + limite de usuários — se preferir, pode ser separado em um bloco próprio.

## Pontos que precisam da sua decisão

1. Teste grátis passa a liberar Profissional por 3 dias (recomendo, vende mais) ou continua Básico?
2. Convite de funcionário entra no Bloco 9 ou vira Bloco 9.1?
3. Emergência: hoje é feature exclusiva de premium e está no menu de todos. Mantemos como está, sem depender dela na nova matriz.
