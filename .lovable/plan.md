# Plano de Correção - Erro na Tela de Configurações

O erro relatado ("Rendered more hooks than during the previous render") ocorre porque a tela de Configurações está violando as "Regras dos Hooks" do React, chamando hooks condicionalmente após um retorno antecipado de carregamento. Além disso, identifiquei um uso incorreto de `useMemo` para efeitos colaterais no componente de mensagens.

## Problemas Identificados

1.  **Violação de Hooks em `src/routes/configuracoes.tsx`**: Três hooks `useMemo` (dinheiro, num, txt) estão definidos após o bloco `if (isLoading || !form)`, o que faz com que a ordem e quantidade de hooks mude entre o estado de carregamento e o estado final.
2.  **Efeito Colateral Incorreto em `src/components/mensagens-config-card.tsx`**: O uso de `useMemo` para atualizar o estado `templateLocal` é uma prática desencorajada que pode causar problemas de renderização no React 19.

## Ações

### 1. Corrigir Ordem de Hooks
- Mover as definições de `num`, `dinheiro` e `txt` (hooks `useMemo`) para antes do bloco de verificação de `isLoading` em `src/routes/configuracoes.tsx`.

### 2. Corrigir Efeito de Sincronização de Templates
- Alterar o `useMemo` que sincroniza `templateLocal` para `useEffect` em `src/components/mensagens-config-card.tsx`.

### 3. Melhorar Resiliência do Componente de Mensagens
- Adicionar tratamento para o estado de erro ou templates vazios para garantir que a interface não quebre se a consulta falhar.

## Detalhes Técnicos
- Certificar que todos os hooks (`useMemo`, `useCallback`, `useEffect`) sejam chamados incondicionalmente no topo do componente.
- Ajustar os helpers de formulário para lidar com o estado `null` de `form` com segurança até que os dados sejam carregados.
