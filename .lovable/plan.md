# Plano de Implementação: Checkout Transparente Asaas

Este plano descreve a substituição do redirecionamento externo pelo Checkout Transparente do Asaas no Gestor Pro, permitindo pagamentos via PIX e Cartão de Crédito diretamente na plataforma.

## 1. Backend: Novas Server Functions e Lógica de Cartão

### 1.1. Lógica do Asaas (lib/assinatura-asaas.server.ts)
*   Adicionar função `processarPagamentoCartao` que utiliza `POST /payments` ou `POST /subscriptions` com os dados do cartão (tokenizado ou direto, conforme suporte da API do Asaas para checkout transparente).
*   Integrar com a validação de dados do pagador já existente.

### 1.2. Server Functions (lib/assinatura-asaas.functions.ts)
*   Criar `confirmarPagamentoCartao`: Server function protegida que recebe os dados do cartão e do plano, invoca a lógica do Asaas e retorna o status da transação.
*   Atualizar `prepararPagamentoPix` para garantir que retorna `encodedImage` e `payload` conforme solicitado.

## 2. Frontend: Interface de Checkout na página /plano

### 2.1. Novo Componente: Formulário de Cartão (components/cartao-form.tsx)
*   Interface elegante para Número do Cartão, Nome, Validade e CVV.
*   Validação local (regex, luhn).
*   Estado de carregamento integrado.

### 2.2. Novo Componente: Modal/Seção PIX (components/pix-checkout.tsx)
*   Exibição do QR Code (Base64).
*   Campo "Copia e Cola" com botão de cópia.
*   Instruções claras de pagamento.

### 2.3. Atualização da Página de Plano (routes/plano.tsx)
*   Substituir o redirecionamento por uma visualização de "Checkout Ativo" na própria página.
*   Integrar os novos componentes de Cartão e PIX.
*   Implementar feedbacks de sucesso (Aprovado) e erro (Recusado) em tempo real.

## Detalhes Técnicos

*   **Segurança**: Os dados do cartão serão enviados via HTTPS diretamente para a Server Function, que por sua vez se comunica com o Asaas. *Nota: Para conformidade PCI total em larga escala, o ideal seria o uso de SDK do Asaas para tokenização no cliente, mas seguiremos o fluxo de API direta conforme solicitado para agilidade no ambiente controlado.*
*   **UX**: Uso de `Skeleton` durante o processamento das chamadas de API.
*   **Ambiente**: Respeito às variáveis `ASAAS_ENV` para alternar entre Sandbox e Produção.
