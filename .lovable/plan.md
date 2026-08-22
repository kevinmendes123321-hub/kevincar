# Auditoria do Dashboard em produção — nada foi perdido

## Resultado da auditoria (somente leitura, nenhum dado alterado)

- Banco de produção: é o mesmo projeto/banco atual do Gestor Pro. Não existe um segundo banco com dados antigos — todos os registros históricos estão aqui.
- Organização: existe apenas **uma** organização com ordens de serviço (`b53637ae-…cc6b`). Todos os 159 registros pertencem a ela, então RLS/`organization_id` não está escondendo nada.
- Total de ordens de serviço no banco: **159**
  - Junho/2026: 59
  - Julho/2026: 57
  - Agosto/2026: **43**
- O "43 Total de serviços" é exatamente o total de **agosto**, porque o Dashboard abre com o filtro padrão do mês atual (dia 1º até hoje).
- A lista "Últimos serviços" mostra propositalmente só os **5 mais recentes** do período filtrado.

## Por que os dados "sumiram"

Não sumiram. São dois comportamentos de exibição somados:
1. filtro de período padrão = mês atual (esconde junho e julho);
2. lista de últimos serviços limitada a 5 linhas.

Nenhuma diferença de banco, de chaves da Vercel ou de organização foi encontrada.

## Correção proposta (apenas interface, sem tocar em dados)

1. Deixar explícito no card "Total de serviços" e no topo do Dashboard qual período está sendo somado (ex.: "Agosto/2026" ou "Todo o período"), para o número nunca parecer o total geral.
2. No bloco "Últimos serviços": mostrar 10 registros e um link "Ver todas as 159 ordens" que abre `/ordens` sem filtro de data.
3. Adicionar no filtro de período o atalho "Todo o período" bem visível (hoje existe como `?tudo=1`, pouco descoberto).

Opcional, se preferir: mudar o padrão de abertura do Dashboard para "Todo o período" em vez de mês atual.

## Detalhes técnicos

- `src/routes/index.tsx`: `range` padrão usa `startOfMonth(hoje)`; `ultimos` faz `.slice(0, 5)`. Ajustes ficam restritos a este arquivo (rótulo do período, `slice(0,10)`, link para `/ordens`, botão do atalho).
- Nenhuma migration, seed, delete ou alteração de RLS.
