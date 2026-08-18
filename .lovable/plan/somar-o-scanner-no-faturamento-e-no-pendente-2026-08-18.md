# Somar o scanner no faturamento e no pendente

## O que está errado

No Dashboard, os cards de Faturamento total, Recebido e Pendente usam só o valor do serviço e ignoram o valor do scanner. Hoje há 3 lançamentos não pagos: R$ 230 de serviço + R$ 60 de scanner. O Pendente mostra R$ 230, quando deveria mostrar R$ 290.

## Correção

- Cada lançamento passa a valer `valor do serviço + valor do scanner` no cálculo de Faturamento total, Recebido e Pendente.
- O card "Arrecadado com scanner" continua igual (só o scanner), e o gráfico mensal também passa a incluir o scanner para bater com o faturamento.
- O card "Faturado hoje" já soma os dois, fica como está.

## Detalhes técnicos

- Em `src/routes/index.tsx`: criar um helper `valorTotal(l) = Number(l.valor ?? 0) + Number(l.valor_scanner ?? 0)` e usá-lo em `totalBanco`, no filtro de `pendente` e nas somas do gráfico `faturamentoMensal`.
- Sem alteração de banco de dados.
