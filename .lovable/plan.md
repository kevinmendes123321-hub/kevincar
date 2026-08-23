# Modernização Visual da Seção de Planos

Este plano moderniza a seção de planos na landing page (`/inicio`) e na página interna de assinatura (`/plano`), seguindo a identidade visual premium do Gestor Pro (dark, verde esmeralda, bordas discretas, glassmorphism).

## 1. Landing Page (`src/components/marketing/pagina-vendas.tsx`)
- Reformular a seção `#planos` para usar um layout de cards premium.
- Implementar ícones contextuais no topo de cada card (Gráfico para Básico, Maleta para Profissional, Coroa para Premium).
- Adicionar badges e destaques visuais para o plano "Profissional" (Mais Escolhido).
- Melhorar a hierarquia de preços (R$ e /mês menores, valor em negrito grande).
- Padronizar altura e espaçamentos dos cards.

## 2. Página Interna (`src/routes/plano.tsx`)
- Aplicar o mesmo design de cards para o seletor de planos interno.
- Manter a lógica de assinatura e seleção de forma de pagamento intacta.
- Integrar os novos ícones e estilos de badges.

## 3. Estilo e Componentes
- Usar tokens de cor do projeto (`primary`, `card`, `border`, `success`).
- Aplicar `border-radius` entre 16px e 18px.
- Adicionar efeitos de glow sutil e glassmorphism (`backdrop-blur`).
- Garantir que todos os recursos herdados (ex: "Tudo do Básico +") sejam destacados visualmente em verde.

## Detalhes Técnicos
- **Cards**: Fundo `bg-card/40` com borda discreta `border-border/50`.
- **Ícones**: Envolvidos em containers `bg-success/10` arredondados.
- **Badge Destaque**: Substituir "Recomendado" por "MAIS ESCOLHIDO" no Profissional, com borda verde evidente.
- **Preços**: Usar `text-4xl font-black` para o valor principal.
- **Botões**: Manter a funcionalidade original de `assinar(p.id)` e links para `/criar-conta`.
