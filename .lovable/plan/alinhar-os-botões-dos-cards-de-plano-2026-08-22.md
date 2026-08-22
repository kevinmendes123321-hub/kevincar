# Alinhar os botões dos cards de plano

Somente ajuste visual na tela "Meu plano". Nada de preço, texto, plano ou funcionalidade muda.

## Problema

Cada plano tem uma quantidade diferente de itens na lista de recursos. Como os cards não têm altura igual e o botão fica logo depois da lista, o botão "Assinar" de cada card termina numa altura diferente — um em cima, um no meio, um embaixo.

## Correção

Em `src/routes/plano.tsx`, nos três cards de plano:

- Esticar todos os cards da linha à mesma altura (`items-stretch` na grade e `h-full` no card).
- Transformar o card em coluna flexível, com a lista de recursos ocupando o espaço restante.
- Ancorar o botão na base do card (`mt-auto`), de modo que os três botões fiquem alinhados na mesma linha.
- No celular nada muda no comportamento: os cards continuam empilhando normalmente.

## Arquivo alterado

- `src/routes/plano.tsx`
