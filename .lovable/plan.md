# Plano de Modernização Visual da Página "Meu Plano"

Este plano visa modernizar exclusivamente a interface da página "Meu plano", seguindo a nova identidade visual premium do Gestor Pro. Nenhuma funcionalidade de backend, RLS ou integração com Asaas será alterada.

## 1. Estrutura e Layout Principal
- Atualizar `src/routes/plano.tsx` para adotar o novo padrão de cores (fundo escuro, cards navy/black).
- Implementar cabeçalho com título "Meu plano" e subtítulo "Gerencie sua assinatura e dados de cobrança".

## 2. Card "Situação Atual" (Premium)
- Criar um card horizontal com bordas arredondadas (14px-18px), glow verde sutil e fundo escuro.
- Adicionar ícone de coroa em quadrado arredondado.
- Exibir badge dinâmico do plano (Premium, Profissional, etc.) e status da assinatura.
- Incluir coroa decorativa de baixa opacidade no fundo do card.

## 3. Card "Dados de Cobrança" (Unificado)
- Consolidar todos os campos em um único card elegante em `src/components/dados-cobranca.tsx`.
- Adicionar cabeçalho com ícone de documento e texto explicativo.
- Incluir selo visual "Seus dados estão seguros" com ícone de cadeado.
- Reorganizar grid de inputs para desktop:
  - Linha 1: Nome completo (4/6) | CPF/CNPJ (2/6)
  - Linha 2: E-mail (4/6) | Telefone (2/6)
  - Linha 3: CEP (2/6) | Endereço (3/6) | Número (1/6)
  - Linha 4: Complemento (2/6) | Bairro (2/6) | Cidade (1/6) | UF (1/6)

## 4. Modernização de Inputs e Botão
- Aplicar estilo premium aos inputs: fundo escuro, bordas discretas, border-radius 10px-12px e ícones contextuais à esquerda (Lucide).
- Estilizar botão "Salvar" com gradiente verde sutil, ícone de disquete e transições suaves.
- Adicionar mensagem de segurança ao lado do botão.

## 5. Responsividade
- Garantir que o layout se adapte perfeitamente ao mobile, empilhando campos e cards sem perda de funcionalidade.

## Detalhes Técnicos
- **CSS**: Utilização de tokens Tailwind definidos em `src/styles.css`.
- **Componentes**: Reuso de componentes shadcn/ui (Card, Input, Badge, Button) com customização inline via classes Tailwind.
- **Ícones**: Utilização da biblioteca Lucide já presente no projeto.
- **Dados**: Preservação total da lógica de `useAcesso` e funções de servidor do Asaas.
