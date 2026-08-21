# Tema claro "Verde Confiança"

Deixar o modo claro com a mesma identidade verde da referência: fundo branco levemente esverdeado (menta), cards brancos com borda verde suave, ícones em círculos verde-claro, textos em verde-escuro/grafite. O tema escuro fica exatamente como está.

## O que muda

- Fundo geral: branco-menta muito claro (em vez do cinza-azulado atual).
- Cards e popovers: branco puro, com sombra suave e borda verde bem clara.
- Textos: título/valor em verde-escuro quase preto; rótulos secundários em verde-acinzentado.
- Bordas, inputs, muted/secondary/accent: tons de verde muito claros no lugar dos tons azulados (slate).
- Sidebar clara: verde-escuro profundo (não mais navy azulado), mantendo contraste do texto.
- Gráficos: paleta recalibrada para variações de verde.
- Verde principal (#16A34A) e estados de sucesso/atenção/erro permanecem.

## Detalhes técnicos

Alterações restritas ao bloco `:root` de `src/styles.css` (todos os valores em oklch):
`--background`, `--card`, `--popover`, `--foreground`/`--card-foreground`/`--popover-foreground`, `--secondary`, `--muted`, `--muted-foreground`, `--accent`, `--border`, `--input`, `--navy`, `--chart-1..5`, `--sidebar*` e `--shadow-card` (sombra com leve tom verde).

Nenhum componente é alterado — tudo já consome tokens semânticos. Verificação visual no dashboard mobile e desktop em modo claro após a mudança.
