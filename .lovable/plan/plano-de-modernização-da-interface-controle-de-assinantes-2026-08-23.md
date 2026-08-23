# Plano de Modernização da Interface: Controle de Assinantes

Modernizar a interface do painel administrativo de assinantes (Super Admin) para um design SaaS premium, mantendo todas as funcionalidades existentes e a identidade visual baseada em verde esmeralda e tons escuros.

## Alterações

### 1. Cabeçalho e Identidade
- Atualizar o componente `PageHeader` em `src/routes/assinantes.tsx` para incluir um ícone de `Users` em um quadrado arredondado verde escuro.
- Estilizar o botão "Nova oficina" com fundo verde, ícone de `Plus` e altura compacta.

### 2. Indicadores (Bento Grid)
- Transformar a seção "Resumo do negócio" em um grid de 5 cards compactos.
- Adicionar ícones específicos para cada status (Users, CircleCheck, FlaskConical, CircleAlert, PauseCircle).
- Aplicar cores semânticas discretas aos indicadores (verde, azul/roxo, vermelho, laranja).

### 3. Financeiro e Planos
- Redesenhar os cards financeiros ("Receita deste mês" e "Previsão próximo mês") lado a lado no desktop.
- Adicionar ícones de `Wallet` e `TrendingUp` e destacar valores reais em verde.
- Modernizar a seção "Assinantes por plano" com 3 cards lado a lado no desktop, usando ícones de `Award`, `Briefcase` e `Crown` com cores temáticas discretas.

### 4. Busca, Filtros e Tabela
- Alinhar busca (com ícone de lupa), seletores de plano/status e switch de arquivados em uma única linha no desktop.
- Modernizar a tabela de assinantes:
    - Adicionar ícone de `Building2` em verde antes do nome da oficina.
    - Transformar planos e status em badges compactos e coloridos.
    - Adicionar indicadores de "tempo restante" no vencimento (quando disponível).
    - Atualizar botões de ação para ícones dentro de pequenos quadrados arredondados com tooltips.

### 5. Layout e Responsividade
- Reduzir paddings e margens para maior densidade de informação.
- Implementar visualização em mini-cards para dispositivos móveis para evitar overflow horizontal.

## Detalhes Técnicos
- **Cores**: Usar tokens Tailwind para verde esmeralda (`emerald-500`), verde escuro (`emerald-950/50`), vermelho (`destructive`) e laranja (`warning`).
- **Componentes**: Utilizar `Badge`, `Tooltip`, `Button`, `Card` da biblioteca shadcn/ui.
- **Ícones**: Lucide React (já instalado).
- **Sem alteração de lógica**: Todas as queries, mutations e funções de servidor (`listarAssinantes`, `resumoAssinaturas`, etc.) serão preservadas integralmente.

## Segurança
- RLS e permissões de Super Admin permanecem intocadas.
- Nenhum dado sensível será exposto ou alterado.
