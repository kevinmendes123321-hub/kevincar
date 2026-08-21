# Correção global de contraste nos campos de formulário (tema escuro)

## O que foi verificado

- `src/components/ui/input.tsx` e `textarea.tsx` não definem cor de texto própria: herdam do contexto. Dentro de blocos com fundo/cor herdada diferente, o texto digitado pode sair escuro.
- Nenhum dos dois define `caret-color` nem cor de seleção.
- O tema escuro define `color-scheme: dark`, mas apenas no `.dark`, que é aplicado no `body`. Confirmado no preview: `html` está com `color-scheme: normal`. É isso que faz o navegador tratar a página como clara para elementos nativos — autofill de e-mail/senha, seletores nativos de data/hora, setas de campos numéricos e barras de rolagem.
- Não existe nenhuma regra para `:-webkit-autofill` no projeto, então o Chrome aplica fundo claro + texto preto no autofill de login/senha.

## Correção proposta (somente contraste/legibilidade)

Tudo concentrado em dois lugares: os tokens/CSS global e os componentes base de UI.

### 1. `src/styles.css`

- Aplicar `color-scheme` também na raiz (`:root` claro / raiz em modo escuro), para que autofill, pickers nativos, spinners e scrollbars sigam o tema.
- Regra global de autofill (`input:-webkit-autofill` e variantes hover/focus/active): forçar texto com `-webkit-text-fill-color: var(--foreground)`, fundo do campo via `box-shadow: inset 0 0 0 1000px` na cor do campo e `caret-color: var(--foreground)`.
- Regra global de seleção de texto (`::selection`) com fundo primário e texto legível.
- Estilo do placeholder mais discreto porém visível no escuro (usar `--muted-foreground`, já com contraste adequado).

### 2. Componentes base

- `src/components/ui/input.tsx`: adicionar `text-foreground`, `caret-color` do texto, `placeholder:text-muted-foreground`, borda visível e `disabled:opacity` ajustada para permanecer legível (troca de opacidade muito baixa por texto `muted-foreground`).
- `src/components/ui/textarea.tsx`: mesmas garantias.
- `src/components/ui/select.tsx`: `text-foreground` no trigger e ícone com opacidade suficiente para ficar visível no escuro.
- Ícones dentro de campos (lupa, olho de senha etc.) passam a usar `text-muted-foreground` onde hoje herdam cor indefinida.

Nada de valores fixos como `text-black`/`#fff`: tudo via tokens semânticos existentes.

## Fora de escopo

Nenhuma alteração em lógica, validações, banco, layout ou funcionalidades. Apenas cor, contraste e legibilidade.

## Teste

Verificação em tema escuro, no celular e no desktop, com captura de tela e leitura das cores computadas em:

1. Login (e-mail e senha, incluindo autofill)
2. Criar conta
3. Serviços (nome, preço, duração)
4. OS (valores e observações)
5. Estoque (quantidade, custo, venda)
6. Agenda (horários e observações)
7. Configurações
8. Campo desabilitado

Ao final, informo os arquivos alterados e confirmo o contraste em cada tela.
