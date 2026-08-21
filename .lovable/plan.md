# Alinhar os números do painel de demonstração

Somente a aparência dos três cards de indicadores da página pública de vendas (Recebido no mês, A receber, Ticket médio). Nada de texto, preço, plano ou funcionalidade muda.

## Problema

Hoje o rótulo do indicador quebra em duas linhas quando o espaço é curto ("Recebido no mês", "Ticket médio") e fica em uma linha quando cabe ("A receber"). Como o valor vem logo abaixo do rótulo, cada card empurra o número para uma altura diferente — um número fica em cima e outro embaixo, como na foto.

## Correção

Em `src/components/marketing/demonstracao.tsx`, nos três cards de indicador:

- Reservar altura fixa para o rótulo (equivalente a duas linhas), de modo que o valor comece sempre na mesma altura nos três cards.
- Manter os cards da linha esticados à mesma altura (`items-stretch` / `h-full`) e o valor ancorado na base do card, garantindo alinhamento mesmo se um rótulo mudar de tamanho.
- Manter o valor em uma única linha com a fonte responsiva já existente, sem estourar o card.
- No celular e tablet nada muda no comportamento: os cards continuam empilhando e responsivos.

## Arquivo alterado

- `src/components/marketing/demonstracao.tsx`
