# Dashboard: mês atual, card do dia e cards reordenáveis

## O que muda

1. **Mês atual por padrão**: ao abrir o site, o Dashboard já mostra o período do mês corrente (dia 1º até hoje), sem precisar filtrar. O filtro de calendário continua igual para escolher outro período, com atalhos "Mês atual" e "Limpar" (mostra tudo).

2. **Novo card "Faturado hoje"**: soma dos lançamentos com a data de hoje (serviço + scanner), sempre visível, independente do período filtrado. Todos os cards que já existem continuam: Faturamento, Recebido, Pendente, Total de serviços, Arrecadado com scanner.

3. **Modo de edição para mover os cards**: botão "Editar layout" no topo do Dashboard. Ao ativar:
   - cada card ganha uma alça de arrastar e pode ser movido para qualquer posição (também dá para reordenar por botões de seta, para funcionar bem no celular);
   - botões "Salvar" e "Restaurar padrão";
   - a ordem escolhida fica salva no navegador, então volta igual na próxima visita.

## Detalhes técnicos

- `src/routes/index.tsx`: quando não há `inicio`/`fim` na URL, o `range` default vira `{ start: startOfMonth(hoje), end: endOfDay(hoje) }`.
- Cálculo `faturadoHoje`: mock + registros de `lancamentos` filtrados por `isSameDay`, somando `valor + valor_scanner`.
- Os KPIs viram uma lista de objetos com `id` estável; a renderização segue um array de ordem no estado.
- Reordenação com drag-and-drop nativo (HTML5 `draggable` + `onDragOver`/`onDrop`) mais setas de mover, sem nova dependência.
- Ordem persistida em `localStorage` (`kevincar:dashboard-kpi-order`), lida em `useEffect` para não quebrar a hidratação; ids desconhecidos são ignorados e novos cards entram no fim.
