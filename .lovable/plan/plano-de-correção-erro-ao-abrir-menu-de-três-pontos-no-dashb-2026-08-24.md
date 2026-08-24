# Plano de Correção: Erro ao Abrir Menu de Três Pontos no Dashboard

O usuário reportou que ao clicar no botão de "três pontos" nos cards do Dashboard, o sistema exibe uma tela de erro ("Não foi possível carregar"). Isso ocorre porque o `DropdownMenu` inserido recentemente no arquivo `src/routes/index.tsx` está causando uma falha de renderização ou conflito de estado que aciona o `ErrorComponent` da raiz do projeto.

## Diagnóstico

1.  **Causa Provável**: O `DropdownMenu` foi adicionado dentro de um `motion.div` do Framer Motion. É possível que o clique no `DropdownMenuTrigger` esteja sendo interceptado incorretamente pelo evento de `drag` do Framer Motion (já que o Dashboard tem modo de edição com drag and drop) ou que o `Link` dentro do `DropdownMenuItem` esteja recebendo parâmetros de busca (`search`) que o TanStack Router não consegue validar corretamente, resultando em um erro fatal que sobe para o `root`.
2.  **Sintoma**: A tela de erro exibida no screenshot ("Não foi possível carregar") é o `ErrorComponent` definido em `src/routes/__root.tsx`, que é ativado quando ocorre uma exceção não tratada em qualquer rota.

## Ações Propostas

### 1. Ajuste no DropdownMenu do Dashboard
*   **Parar Propagação**: Garantir que o clique no botão de três pontos (`DropdownMenuTrigger`) não propague para os elementos pai, evitando gatilhos indesejados de animação ou drag.
*   **Correção do Link**: Verificar a tipagem e a passagem de parâmetros no componente `Link` dentro do menu. O TanStack Router é rigoroso com o objeto `search`.

### 2. Estabilização da Rota de Ordens
*   Validar que a rota `/ordens` trata corretamente os parâmetros `pago`, `inicio` e `fim` enviados pelo Dashboard, garantindo que valores `undefined` ou nulos não quebrem o `loader` ou o componente.

### 3. Melhoria no Tratamento de Erros (Opcional, mas recomendado)
*   Adicionar um `ErrorBoundary` local no Dashboard para evitar que uma falha em um card específico derrube toda a aplicação.

## Detalhes Técnicos

### Alterações em `src/routes/index.tsx`
*   Adicionar `onClick={(e) => e.stopPropagation()}` no `DropdownMenuTrigger` ou no botão interno.
*   Revisar o objeto `search` no `Link` para garantir que as chaves correspondam exatamente ao que é validado em `src/routes/ordens.tsx`.

### Verificação
*   Testar a abertura do menu em dispositivos móveis e desktop.
*   Validar se a navegação para `/ordens` com os filtros aplicados funciona sem erros.
