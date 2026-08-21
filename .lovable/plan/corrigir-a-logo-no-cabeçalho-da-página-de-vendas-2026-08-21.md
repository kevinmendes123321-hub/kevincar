# Corrigir a logo no cabeçalho da página de vendas

Só a logo da landing pública. Nada de tamanho, posição, menu, textos, cores, planos, links ou outras telas.

## Causa

O componente de logo (`src/components/logo.tsx`) escolhe entre a versão clara e a escura pelo tema do sistema/app (`useTema`). A landing já é sempre escura por uma classe local, mas essa classe não é lida pelo componente — então, no celular em modo claro, ele entrega a logo de fundo claro (texto escuro), que some sobre o fundo escuro. No desktop em modo escuro ele acerta por coincidência.

## Correção

Na página de vendas (`src/components/marketing/pagina-vendas.tsx`), usar explicitamente a variante para fundo escuro no cabeçalho — e, pela mesma razão visual, no rodapé público — em vez da variante que depende do tema. Sem `filter`, `invert`, `brightness` ou `opacity`; classes de tamanho (`h-7 w-auto`) permanecem idênticas.

Resultado: mesma logo nítida em desktop, tablet e celular, independente de `prefers-color-scheme`, tema do navegador ou tema escolhido dentro do sistema.

## Arquivo alterado

- `src/components/marketing/pagina-vendas.tsx` (duas ocorrências de `<Logo variante="completa" ...>` passam a `variante="completa-escura"`)
