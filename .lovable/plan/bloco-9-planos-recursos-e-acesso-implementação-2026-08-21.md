# Bloco 9 — Planos, Recursos e Acesso (implementação)

Decisões já fechadas: teste grátis = 3 dias com Premium completo; matriz Básico/Profissional/Premium; gate em interface, rota e servidor; downgrade nunca apaga dados; Emergência fica como está; convite e limite de usuários ficam para o 9.1.

## 1. Banco

Migration (estrutura, sem apagar dados):

- Função `plano_efetivo(org)`: durante o teste válido devolve `premium`; assinatura `ativa` devolve o plano contratado; vencida/suspensa/cancelada/teste expirado devolve nulo (nenhum recurso).
- Função `org_tem_recurso(feature, org)`: super admin sempre true; caso contrário consulta `plan_features` pelo plano efetivo.
- Regras de acesso reescritas em `despesas`, `produtos`, `estoque_movimentacoes`, `os_anexos`, `funcionarios`: **leitura continua liberada para a própria oficina** (por isso o downgrade não esconde nem apaga nada no banco) e **criação/edição/exclusão passam a exigir o recurso do plano**.

Cadastro de features (inserção de dados, sem migration de estrutura):

- Profissional ganha: `equipe`, `portal_cliente`, `anexos_os`, `estoque`, `financeiro_avancado`, `agenda`.
- Premium ganha tudo do Profissional + `relatorios_avancados` e `ia_tecnica`.
- Básico permanece com `clientes`, `ordens`, `veiculos`.
- `emergencia` e `relatorios` ficam como estão (nada depende delas na nova matriz).

## 2. Teste grátis Premium

`getContextoAcesso` passa a calcular o **plano efetivo**: em teste válido carrega as features do Premium; assinatura ativa usa o plano contratado; status bloqueado não libera recurso nenhum. A faixa do topo passa a mostrar "Teste Premium — X dias restantes". Ao expirar, permanece a tela de bloqueio atual, sem tocar em nenhum dado.

## 3. Arquivos

Criar:
- `src/lib/planos.ts` — catálogo de recursos (nome, plano mínimo, benefício) e rótulos dos planos.
- `src/lib/plano.server.ts` — `exigirRecurso(supabase, userId, feature)` para as server functions.
- `src/components/recurso-gate.tsx` — tela de bloqueio/upsell por rota + diálogo "Recurso disponível no plano Profissional".

Alterar:
- `src/lib/assinaturas.functions.ts` (plano efetivo, `em_teste`, recursos) e `src/hooks/use-acesso.ts` (`temRecurso`, `planoDoRecurso`, `emTeste`).
- `src/components/auth-gate.tsx` (faixa "Teste Premium").
- `src/components/app-sidebar.tsx` (cadeado 🔒 nos itens bloqueados, clique abre o diálogo de upgrade — desktop e mobile usam o mesmo menu, sem mudar layout).
- Rotas `estoque.tsx`, `mecanicos.tsx`, `relatorios.tsx`, `agenda.tsx` envolvidas por `RecursoGate` (URL direta também bloqueia).
- `src/routes/ordens.tsx`: anexos, seleção de produto do estoque, responsável, link do portal e leitura de placa só aparecem com o recurso liberado.
- `src/routes/index.tsx`: cartões avançados (despesas, resultado estimado, ticket médio, meta, comparativos, rankings) só com `financeiro_avancado`.
- Server functions com gate de plano: `estoque.functions.ts`, `os-anexos.functions.ts`, `equipe.functions.ts`, `placa.functions.ts` (hoje sem autenticação — passa a exigir login + recurso) e `portal.functions.ts` (link público valida o plano da oficina dona da OS).

## 4. Testes

Consulta direta ao banco simulando cada plano + navegação: Básico usa clientes/OS; Básico bloqueado em Estoque pelo menu e por URL direta; chamada direta da server function de estoque no Básico é recusada; Profissional acessa Estoque, Equipe, Portal e anexos; Premium acessa tudo; teste grátis vê Premium com contador; assinatura vencida/suspensa bloqueia; downgrade preserva produtos, fotos, funcionários e movimentações; upgrade devolve o acesso.

Ao final informo migrations aplicadas, features cadastradas, arquivos alterados, gates e resultado dos testes.
