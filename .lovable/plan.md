# Corrigir valores do Dashboard (pendente R$ 600)

## O que está acontecendo

Os lançamentos salvos no banco hoje são:

- Fiorino branca – Farol: R$ 50 (não pago)
- Ecosport – Injeção Eletrônica: R$ 100 + R$ 60 de scanner (não pago)
- Injeção Eletrônica: R$ 80 (não pago)

Somando com os R$ 310 pendentes do histórico, o valor correto a receber é **R$ 600**.

O Dashboard mostra menos porque, ao calcular faturamento, recebido e pendente, ele soma apenas o campo "valor do serviço" e **ignora o valor do scanner**. Os R$ 60 do scanner ficam de fora do total e do pendente (aparecem só no cartão "Arrecadado com scanner").

## Correção

Na página do Dashboard:

1. Passar a considerar `valor + valor do scanner` como o total de cada lançamento do banco, nos cálculos de:
   - Faturamento total
   - Recebido
   - Pendente
   - Gráfico de faturamento mensal
   - Lista de últimos lançamentos
2. Manter o cartão "Arrecadado com scanner" como está (apenas a parcela de scanner).
3. Garantir atualização imediata: a consulta de lançamentos do Dashboard passa a revalidar ao voltar para a página, para que um lançamento novo apareça sem precisar recarregar.

## Detalhe técnico

Arquivo: `src/routes/index.tsx`. Criar um helper `valorTotalLancamento(l) = Number(l.valor ?? 0) + Number(l.valor_scanner ?? 0)` e usá-lo em `totalBanco`, `pendente`, `faturamentoMensal` e `ultimos`. No `useQuery` dos lançamentos, ativar `refetchOnWindowFocus`/`refetchOnMount`.
