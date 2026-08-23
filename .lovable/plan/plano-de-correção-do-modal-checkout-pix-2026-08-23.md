# Plano de Correção do Modal Checkout Pix

Correção de layout, responsividade e exibição do modal Pix na página de Planos, garantindo uma experiência premium e funcional.

## Alterações Sugeridas

### 1. Refatoração do Componente `PixCheckout`
*   **Organização Vertical:** Título "Checkout Pix" seguido de instruções claras.
*   **QR Code Premium:** Centralizado, com container branco de alta legibilidade, tamanho responsivo (180px-240px no desktop).
*   **Campo "Copia e Cola" Aprimorado:** Utilização de `textarea` readonly ou `div` com `word-break: break-all` para exibir o código completo, sem truncamento excessivo em uma linha.
*   **Botão de Ação Destacado:** Botão "Copiar código Pix" largo e intuitivo com feedback visual de sucesso.
*   **Instruções e Expiração:** Textos de ajuda posicionados abaixo das ações, com estilo discreto para data de vencimento.

### 2. Ajustes no Modal em `src/routes/plano.tsx`
*   Garantir que o container do modal (`DialogContent`) não tenha overflow escondido que corte o QR Code.
*   Ajustar a largura máxima do modal para comportar o conteúdo sem esticar excessivamente.

## Detalhes Técnicos
*   Utilização de classes Tailwind para responsividade (`sm:`, `md:`).
*   Framer Motion para animações suaves de entrada.
*   Ícones da biblioteca `lucide-react` para as ações de copiar.
*   Manutenção estrita da lógica de negócio existente (Asaas, Supabase e funções de servidor).

---
*Este plano foca exclusivamente na interface do usuário (UI) conforme solicitado no Bloco 12/Prompt 94.*
