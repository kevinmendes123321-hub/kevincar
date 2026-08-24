# Plano de Correção do Dashboard e Navegação Financeira

O usuário relatou que o erro de carregamento (tela de recuperação de PWA) persiste ao tentar usar as novas funcionalidades de navegação financeira do Dashboard para a tela de Ordens.

## Diagnóstico
1. **Conflito de Eventos**: Embora tenhamos adicionado `e.stopPropagation()` no `DropdownMenuTrigger`, o componente `motion.div` que envolve os cards no Dashboard pode estar capturando eventos de forma agressiva durante o ciclo de vida do dropdown, especialmente em dispositivos móveis ou com interações de arrastar habilitadas.
2. **Ciclo de Renderização do TanStack Router**: A validação de busca em `src/routes/ordens.tsx` pode estar falhando silenciosamente ou causando uma re-renderização infinita se os parâmetros `inicio` e `fim` não estiverem no formato exato esperado durante a transição.
3. **Z-Index e Visibilidade**: A interação com o menu dropdown dentro de um elemento com `motion` e `backdrop-blur` pode causar falhas de renderização no motor do navegador (especialmente Safari/iOS), levando ao erro capturado pelo `ErrorBoundary`.

## Ações Propostas

### 1. Estabilização do Dashboard (`src/routes/index.tsx`)
- Mover o `DropdownMenu` para fora da área de clique principal do card ou isolar completamente seu container.
- Substituir o clique direto por um botão de ação mais explícito que desabilite temporariamente os gestos do `framer-motion` enquanto o menu está aberto.
- Garantir que a formatação de data para a URL utilize `format(date, "yyyy-MM-dd")` de forma segura, tratando casos onde a data pode ser inválida.

### 2. Robustez na Tela de Ordens (`src/routes/ordens.tsx`)
- Refatorar a `validateSearch` para ser mais resiliente a tipos inesperados.
- Garantir que o estado inicial de `periodo` e `filtro` seja sincronizado corretamente com a URL sem causar loops de atualização de estado.
- Adicionar logs de depuração (apenas em desenvolvimento) para rastrear falhas na carga inicial.

### 3. Melhoria na Recuperação de Erros (`src/routes/__root.tsx`)
- Ajustar o `ErrorComponent` para oferecer uma limpeza de cache mais granular antes de forçar o recarregamento total, evitando que o usuário fique preso na tela de erro.

## Detalhes Técnicos
- Utilizar `useNavigate` em vez de `<Link>` direto no menu do Dashboard para ter mais controle sobre a transição e evitar conflitos de eventos de clique.
- Ajustar a prop `layout` do Framer Motion para evitar saltos visuais que quebram o contexto de renderização do Dropdown.

O objetivo é eliminar a tela preta de "Não foi possível carregar" e garantir que o filtro de "Recebido/Pendente" funcione perfeitamente.
