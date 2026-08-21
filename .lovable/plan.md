# Modo escuro como padrão + botões visíveis no escuro

## O que muda

1. **Escuro vira o tema principal**
   - Quem nunca escolheu tema passa a abrir o sistema já no escuro (hoje o padrão é "seguir o aparelho").
   - Quem já escolheu claro ou escuro continua com a escolha salva.
   - O tema é aplicado antes da tela aparecer, sem piscar branco ao carregar.
   - As opções Claro / Escuro / Sistema continuam disponíveis em Configurações → Aparência.

2. **Botões que "somem" no escuro**
   - Hoje, no escuro, vários tons (fundo secundário, "accent" e "muted") são praticamente a mesma cor do card, e as bordas têm só 10% de branco. Resultado: botões contorno (outline), secundários e fantasma (ghost) ficam invisíveis dentro de cards e diálogos.
   - Correção: separar esses tons no tema escuro e reforçar contraste dos botões:
     - `secondary` e `accent` ficam um degrau mais claros que o card; `muted` continua sutil, mas distinto.
     - Bordas (`border` / `input`) sobem para um branco mais perceptível.
     - Botão `outline` deixa de usar o fundo da página e passa a usar um fundo transparente com borda visível, para funcionar tanto sobre a página quanto dentro de cards.
     - Botão `ghost` ganha realce visível no hover/foco.
   - Efeito colateral positivo: inputs, selects, tabelas e badges que usam os mesmos tokens também ganham contorno visível.

3. **Varredura dos demais pontos de baixo contraste no escuro**
   - Revisar telas principais no escuro (Dashboard, Ordens, Estoque, Financeiro/Relatórios, Equipe, Configurações, Assinantes, diálogos e a sidebar) procurando texto ou controle que suma.
   - Corrigir apenas via tokens do design system — nada de cor fixa como `text-white` / `bg-[#...]`.
   - A página pública de vendas continua com o tema escuro fixo dela, sem alteração.

## Detalhes técnicos

- `src/lib/tema.ts`: padrão de `lerTema()` passa de `"sistema"` para `"escuro"`; `TEMA_INLINE_SCRIPT` usa o mesmo fallback.
- `src/styles.css`, bloco `.dark`: ajustar `--secondary`, `--accent`, `--muted`, `--border`, `--input`, `--ring` (e os equivalentes de sidebar, se necessário) para criar escala de elevação sobre `--card`.
- `src/components/ui/button.tsx`: variantes `outline` e `ghost` com borda/hover explícitos por token.
- Verificação: capturas com Playwright em desktop e celular (392px) no escuro, comparando as telas listadas antes/depois.
