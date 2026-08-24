# Carregamento inicial do Dashboard com Skeleton

Hoje o Dashboard renderiza imediatamente com valores calculados a partir de listas vazias (R$ 0,00, "0", gráfico sem pontos) e depois troca pelos valores reais quando as consultas terminam. A proposta é mostrar o Skeleton já existente no projeto (`src/components/ui/skeleton.tsx`) nesse intervalo.

## O que muda

Somente `src/routes/index.tsx` (tela do Dashboard).

1. Passar a acompanhar o estado de carregamento das consultas que alimentam os indicadores: ordens/lançamentos, itens financeiros, despesas e dados da organização (meta do mês).
2. Enquanto a primeira carga estiver em andamento, no lugar dos valores:
   - cada card grande de KPI mostra barras de Skeleton no lugar do rótulo, do valor e do subtítulo, mantendo o mesmo card, o mesmo ícone-espaço e o mesmo padding — portanto a mesma altura e largura;
   - os mini cards do "Resumo do Período" mostram Skeleton no lugar do número e do texto, dentro do mesmo card;
   - o gráfico de Faturamento mostra um Skeleton ocupando exatamente os mesmos 300px de altura reservados hoje;
   - as listas "Últimos serviços" e "em atendimento" mostram algumas linhas de Skeleton com a altura das linhas reais, em vez do texto "Nenhum registro".
3. Atualizações em segundo plano (refetch depois que já existem dados) continuam mostrando o conteúdo atual — o Skeleton só aparece quando ainda não há dado nenhum.

## Preservado sem alteração

- Cores, tokens visuais e identidade.
- Ordem dos cards, drag/reordenar e o localStorage da ordem.
- Todos os cliques de navegação dos cards (inclusive o novo comportamento do card "Meta do mês").
- Cálculos, consultas, banco, Supabase, Asaas e regras de negócio.

## Detalhe técnico

- Reuso do componente `Skeleton` de `@/components/ui/skeleton`; nenhum componente novo de loading é criado.
- O sinal de carregamento vem dos próprios `useQuery` já existentes (estado de pendência da primeira busca), sem alterar `queryKey`, `queryFn` nem filtros.
- Consultas desabilitadas por plano/permissão (despesas e itens financeiros só rodam com `financeiro_avancado`/`financeiro.ver`) não contam como "carregando", para não travar o Skeleton indefinidamente.
- A estrutura JSX dos cards não é reorganizada: apenas o conteúdo interno (valor/subtítulo/gráfico) alterna entre Skeleton e conteúdo real, o que garante altura idêntica e evita layout shift no Safari/iOS.
