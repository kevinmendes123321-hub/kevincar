# Corrigir valores estourando os cards da demonstração

Só o painel de demonstração da landing (`src/components/marketing/demonstracao.tsx`). Nada de conteúdo, cores, layout geral ou outras telas.

## Causa

Os três indicadores (Recebido no mês, A receber, Ticket médio) usam `whitespace-nowrap` com um tamanho de fonte em `clamp()` calculado a partir da largura da **janela** (`vw`), não da largura do card. Quando a coluna do painel fica estreita (grid de 3 colunas dentro do hero), o texto "R$ 18.420,00" continua grande e sem quebra, então transborda a borda do card — exatamente o que aparece no print.

## Correção

- Transformar cada card de indicador em container de consulta (`@container`) e dimensionar o valor pela largura do próprio card (`cqi`) em vez de `vw`, com um mínimo menor. Assim o número encolhe suavemente antes de encostar na borda.
- Adicionar `overflow-hidden` no card e no parágrafo do valor, garantindo que nada escape da caixa mesmo no pior caso.
- Manter `whitespace-nowrap` (valor em uma linha só), rótulo, ícone verde, espaçamentos e o resto do painel iguais.
- Conferir no navegador em desktop, tablet e celular que os três valores ficam dentro dos cards.

## Arquivo alterado

- `src/components/marketing/demonstracao.tsx`
