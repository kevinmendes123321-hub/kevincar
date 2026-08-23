# Modernização do Fluxo de Assinatura

Este plano visa simplificar a página de Planos, removendo os formulários expostos e implementando um fluxo de checkout em duas etapas (Seleção de Método -> Formulário de Pagamento) via modal, conforme solicitado.

## Alterações de Interface

### 1. Limpeza da Página de Planos
- Remover os componentes `DadosCobranca` e `Forma de pagamento` que estão atualmente fixos na página principal de `src/routes/plano.tsx`.
- Atualizar os cards de planos (`PLANOS_VENDA`) para usar o novo botão "Assinar agora →".

### 2. Novo Botão de Ação nos Cards
- Texto: "Assinar agora" seguido de uma seta para a direita (`ArrowRight`).
- Estilo: Verde oficial (`#16A34A`), largura total, cantos arredondados, sem ícone de cartão.

### 3. Modal de Seleção de Método de Pagamento (Etapa 1)
- Ao clicar em "Assinar agora", abrir um modal com o título dinâmico "Assinar plano [Nome do Plano]".
- Subtítulo: "Escolha como deseja realizar o pagamento."
- Dois cards grandes e clicáveis:
  - **Cartão de crédito**: Subtítulo "Cobrança mensal automática", ícone de cartão.
  - **Pix**: Subtítulo "Renovação manual todo mês", ícone de Pix (ou QR Code).
- Estilo: Fundo escuro/verde, bordas discretas, ícones verdes e setas à direita.

### 4. Integração com Fluxos Existentes (Etapa 2)
- Se **Pix** for escolhido: Seguir para o componente `PixCheckout` (já modernizado).
- Se **Cartão** for escolhido: Seguir para o formulário de dados de cobrança e cartão.
  - O formulário de dados de cobrança (ex-`DadosCobranca`) agora será parte do modal de checkout de cartão.
  - Título do modal: "7 Pagamento com cartão" (ou similar conforme mockup).
  - Incluir campos de cobrança (Nome, CPF/CNPJ, E-mail, Telefone) e endereço (CEP, Endereço, etc.) integrados ao fluxo do cartão.

## Detalhes Técnicos

- **Componente Principal**: `src/routes/plano.tsx`.
- **Estado de Checkout**: Utilizar `planoEmCheckout` e `checkoutAtivo` para controlar a visibilidade e o progresso do modal.
- **Estrutura do Modal**: Usar o padrão de `Dialog` do shadcn com sub-telas controladas por estado interno (`'metodo' | 'cartao' | 'pix'`).
- **Dados de Cobrança**: O componente `DadosCobranca` será adaptado para funcionar dentro do modal, possivelmente mesclando-o com `CartaoForm` em um fluxo unificado para evitar excesso de passos.
- **Validação**: Manter a lógica de `validarCobranca` e integração com `prepararPagamentoPix`/`confirmarPagamentoCartao`.
