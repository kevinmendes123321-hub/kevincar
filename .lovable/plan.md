# Dashboard: mês atual por padrão + valor do dia

## O que muda

Ao abrir o site, o Dashboard passa a mostrar automaticamente o **mês corrente** (sem precisar filtrar nada), e ganha um card destacando o **faturamento de hoje**.

- Sem filtro na URL: período assumido = do dia 1º do mês atual até hoje. O botão do calendário mostra "Agosto/2026" (mês vigente).
- Novo KPI "Hoje": soma dos lançamentos com a data de hoje (serviço + scanner), independente do período filtrado.
- KPIs de Faturamento, Recebido, Pendente, Total de serviços e Arrecadado com scanner passam a refletir o mês atual por padrão.
- O gráfico continua mostrando a evolução por mês (junho a agosto) para dar contexto histórico.
- Se a pessoa escolher um período no calendário, tudo passa a seguir esse período; um botão "Mês atual" volta ao padrão e "Limpar" mostra tudo.

## Detalhes técnicos

- `src/routes/index.tsx`: quando `search.inicio`/`search.fim` estão ausentes, o `range` default vira `{ start: startOfMonth(hoje), end: endOfDay(hoje) }` em vez de `null`.
- Adicionar cálculo `faturadoHoje` filtrando mock + `lancamentos` do banco por `isSameDay(data, hoje)`, somando `valor + valor_scanner`.
- Incluir o card "Hoje" na grade de KPIs e um atalho "Mês atual" no popover do calendário.
- A data "hoje" vem de `new Date()` no cliente.
