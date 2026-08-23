# Plano de Melhoria de Contraste e Legibilidade (Modo Claro)

Este plano visa corrigir problemas de legibilidade no tema claro, garantindo que textos e elementos tenham contraste adequado e que o seletor de temas funcione de forma consistente.

## Alterações Propostas

### 1. Ajustes Globais no Design System (`src/styles.css`)
- Revisar as variáveis oklch no bloco `:root` (tema claro) para garantir que tons de texto, bordas e fundos mutados tenham contraste suficiente contra o fundo branco-menta (`--background`).
- Otimizar a cor `--muted-foreground` no tema claro para garantir legibilidade (atualmente em `oklch(0.52 0.032 160)`, será escurecida).

### 2. Componentes e Cores Específicas
- **Logo (`src/components/logo.tsx`)**: Ajustar os filtros de brilho/contraste e a lógica de cores para garantir que o texto "Gestor Pro" e o símbolo sejam nítidos no fundo claro.
- **Dicas e Cards Informativos (`src/routes/criar-conta.tsx`)**: Atualizar o card de "Dica importante" para usar cores semânticas que se adaptem ao tema (atualmente usa `text-slate-300` e `text-white` hardcoded, o que falha no modo claro).
- **Cabeçalhos e Textos (`src/components/page-header.tsx`, `src/routes/configuracoes.tsx`)**: Garantir o uso consistente de `text-foreground` e `text-muted-foreground` ajustados.

### 3. Melhoria na Alternância de Temas (`src/lib/tema.ts`)
- Garantir que a limpeza de classes (`document.body.classList.remove("dark")`) e a aplicação da classe `dark` no `html` sejam robustas para evitar "resíduos" visuais.

## Detalhes Técnicos
- Escurecer `--muted-foreground` no modo claro para aproximadamente `oklch(0.40 0.03 160)` para atingir contraste WCAG AA.
- Substituir classes utilitárias de cores específicas (ex: `text-slate-400`, `text-white` em fundos claros) por variantes semânticas ou condicionais baseadas no estado do tema.
- Revisar `src/components/ui/input.tsx` e `src/components/ui/button.tsx` para garantir que variantes `ghost` e `outline` tenham contraste de borda e texto suficiente.
