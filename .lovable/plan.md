# Ordens de serviço com o mesmo filtro de data do Dashboard

## O que muda

O filtro de período da página "Serviços realizados" passa a funcionar exatamente igual ao do Dashboard:

- Atalhos rápidos no topo do calendário: Hoje, Ontem, Últimos 7 dias, Últimos 30 dias, Mês atual, Mês passado.
- Dois botões "Data inicial" e "Data final": você toca no campo que quer mudar e escolhe o dia no calendário, sem o dia pular sozinho.
- Um calendário de um mês só (melhor no celular) no lugar dos dois lado a lado.
- Botões "Todo o período" e "Aplicar" no rodapé — a lista só muda depois de aplicar.
- O X ao lado continua limpando o filtro.

Os atalhos de mês (Junho, Julho, Agosto) saem, já que "Mês atual" e "Mês passado" cobrem o uso e o intervalo livre continua disponível.

O restante da página (busca, Todos/Pagos/Pendentes, ordenação da data mais recente para a mais antiga, KPIs) continua igual e acompanha o período escolhido.

## Detalhe técnico

Arquivo: `src/routes/ordens.tsx`.

- Substituir o bloco `Popover`/`Calendar` atual (linhas ~696-733) pelo mesmo layout do Dashboard: grid de atalhos, seletor `campoData` ("inicio" | "fim"), `Calendar mode="single"` com `pointer-events-auto`, rodapé com "Todo o período" e "Aplicar".
- Novos estados: `rascunho: DateRange | undefined` e `campoData`; `periodo` só é atualizado ao aplicar.
- Reaproveitar a lógica `selecionarData` do Dashboard (define início e pula para fim; se a data final for menor, inverte).
- Manter `range` (`startOfDay`/`endOfDay`) e `labelPeriodo` como estão; remover `aplicarMes` e a lista de atalhos de mês do popover.
