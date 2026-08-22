# Plano de Modernização do Dashboard (Gestor Pro)

O objetivo é transformar o dashboard atual em uma interface mais profissional, utilizando uma abordagem de "Bento Grid" moderna, tipografia refinada e visualização de dados aprimorada, mantendo a identidade visual do Gestor Pro.

## Alterações Propostas

### 1. Reestruturação do Layout (Bento Grid)
- Substituir o grid uniforme de KPIs por um layout assimétrico e dinâmico.
- Agrupar métricas relacionadas em seções visualmente distintas (Financeiro, Operacional, Crescimento).

### 2. Modernização dos Cards
- Aplicar bordas mais sutis e sombras suaves (efeito glassmorphism leve).
- Melhorar a hierarquia visual dos números e rótulos.
- Adicionar mini-gráficos (sparklines) diretamente nos cards de métricas principais para mostrar tendências instantâneas.

### 3. Visualização de Dados Avançada
- Implementar um gráfico de faturamento mais robusto (Area Chart com gradiente) em vez de barras simples.
- Adicionar indicadores de variação percentual (crescimento/queda) com cores semânticas mais vibrantes.

### 4. Refinamento de Componentes
- Melhorar a seção "Últimos Serviços" com badges de status mais modernos.
- Otimizar o cabeçalho da página com um seletor de período mais elegante.
- Adicionar suporte a "Skeleton Screens" para carregamento suave.

## Detalhes Técnicos
- **Bibliotecas**: Utilização de `recharts` para gráficos avançados (se já não estiver presente, será adicionado ou usaremos componentes customizados com SVG).
- **Styling**: Tailwind CSS v4 com variáveis de tema oklch.
- **Interatividade**: Manter a funcionalidade de "Editar Layout" (Drag and Drop), mas com animações mais fluidas via `framer-motion` (se disponível) ou transições CSS.
- **Responsividade**: Layout adaptável que mantém a legibilidade em telas pequenas e maximiza o espaço em desktops 4K.

## Próximos Passos
1. Atualizar o componente de Dashboard (`src/routes/index.tsx`).
2. Adicionar novos componentes de visualização de dados (Sparklines).
3. Ajustar as variáveis de design no `src/styles.css` se necessário para suporte aos novos efeitos.
