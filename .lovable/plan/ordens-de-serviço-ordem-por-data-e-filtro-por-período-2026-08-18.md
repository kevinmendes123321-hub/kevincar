# Ordens de serviço: ordem por data e filtro por período

## Situação atual

A lista é montada na ordem em que os registros chegam (histórico primeiro, depois o que foi salvo no banco), então os dias aparecem do mais antigo para o mais novo. O filtro existente é apenas um seletor de mês (Junho, Julho, Agosto).

## O que muda

1. **Ordenação decrescente**: os grupos de data passam a começar pela data mais recente e descer até a mais antiga. Dentro de cada dia, os lançamentos mantêm a ordem de cadastro.

2. **Filtro de período com dois calendários lado a lado**: substituir o seletor de mês por um botão de período que abre dois calendários (data inicial e data final), no estilo do filtro do Dashboard.
   - Selecionar um dia só (clicar no mesmo dia nos dois lados) filtra por dia.
   - Atalhos rápidos acima dos calendários: "Este mês", "Junho", "Julho", "Agosto" e "Limpar" (mostra tudo).
   - Em telas pequenas os dois calendários ficam empilhados.

3. **KPIs e cabeçalho acompanham o filtro**: Total faturado, Recebido, Pendente e Serviços passam a refletir o intervalo escolhido (histórico + lançamentos do banco), e o subtítulo mostra o período selecionado.

4. Busca por texto e os botões Todos / Pagos / Pendentes continuam funcionando junto com o período.

## Detalhe técnico

Arquivo: `src/routes/ordens.tsx`.

- Converter a data de cada item para `Date` real (histórico em `dd/MM` + ano do mês; banco em ISO) e guardar no `Item` para ordenar e filtrar.
- Trocar o `Select` de mês por `Popover` + `Calendar` com `mode="range"` e `numberOfMonths={2}`, usando `date-fns` (`startOfDay`, `endOfDay`, `isWithinInterval`) como já é feito no Dashboard.
- `dados` deixa de filtrar por `mesAtual` e passa a unir todo o histórico (junho a agosto) com os lançamentos do banco, aplicando o intervalo escolhido; padrão inicial: mês corrente do histórico (Agosto).
- `grupos` ordenado por data decrescente.
