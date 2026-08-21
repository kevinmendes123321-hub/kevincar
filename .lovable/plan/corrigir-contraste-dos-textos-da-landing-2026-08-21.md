# Corrigir contraste dos textos da landing

Somente cores de texto da página pública de vendas. Nada de layout, tamanho, conteúdo, planos, login, painel ou banco.

## Causa confirmada

No tema escuro, o token `--primary-foreground` passou a ser um verde quase preto (`oklch(0.15 0.03 160)`), porque ele serve de texto **sobre** o verde da marca. As seções "Como funciona" e "Comece a organizar seu negócio hoje" usam `bg-navy text-primary-foreground` — ou seja, texto quase preto sobre fundo quase preto. Por isso só os botões e os números verdes aparecem.

## Correção

Em `src/components/marketing/pagina-vendas.tsx`, nas duas seções com `bg-navy`:

- Títulos: `text-foreground` (branco/quase branco no escuro).
- Parágrafos e textos de apoio: `text-muted-foreground` (cinza claro) no lugar de `text-primary-foreground/70`.
- Bordas dos cards dos passos: borda sutil de `border-border` no lugar de `border-primary-foreground/15`.
- Círculos numerados 1-2-3: continuam verdes com número escuro (contraste correto, verde sobre escuro).
- Botão "Testar grátis por 3 dias": inalterado.
- Botão outline "Ver planos": borda e texto passam a usar tokens de foreground/borda para ficar legível.

A landing continua com tema escuro fixo (classe `dark` no container raiz), independente do aparelho.

## Arquivo alterado

- `src/components/marketing/pagina-vendas.tsx`
