# Plano de Ajuste de Pagamento com Cartão (Asaas)

Ajustar o fluxo de pagamento com cartão para permitir a conclusão sem abrir novas abas, utilizando o checkout oficial do Asaas incorporado via modal sempre que possível, ou melhorando a experiência do checkout transparente já existente.

## Auditoria técnica
1. **Verificação Asaas**: O Asaas permite checkouts incorporados (iframes) em certas condições, mas desencoraja para checkouts recorrentes completos sem configurações de segurança específicas.
2. **Checkout Transparente**: O sistema já possui um `CartaoForm.tsx` e uma função `processarPagamentoCartao` no backend. O problema relatado de "abrir outra aba" parece vir de uma mudança recente ou de um redirecionamento forçado no frontend.
3. **Segurança**: Manteremos a tokenização/processamento direto via servidor (que já está implementado) ou usaremos o link de checkout do Asaas dentro de um iframe controlado se permitido pela política de `X-Frame-Options` do Asaas (Sandbox vs Produção).

## Etapas de Implementação

### 1. Ajuste no Frontend (`src/routes/plano.tsx`)
- Alterar a função `escolherMetodo` para cartão. Atualmente, ela redireciona para `window.location.href = res.url`.
- Se o usuário escolher cartão, em vez de redirecionar para fora, carregaremos o checkout dentro de um modal seguro ou usaremos o formulário transparente que já está no código mas parece desativado ou subutilizado.

### 2. Melhoria no Formulário de Cartão (`src/components/cartao-form.tsx`)
- Garantir que o formulário seja visualmente integrado e transmita segurança (selos, cadeados).
- Adicionar validação em tempo real para evitar erros no backend.

### 3. Integração no Modal de Checkout
- No modal `checkoutAtivo`, se `etapaCheckout === "cartao"`, exibir o `CartaoForm` ou o Iframe do Asaas.
- Capturar o sucesso/erro sem recarregar a página inteira.

### 4. Alternativa de Iframe (Caso Checkout Hospedado seja preferido)
- Se optarmos pelo link hospedado (que é mais seguro contra PCI-DSS para o desenvolvedor), tentaremos carregar a URL em um `<iframe>` dentro do modal.
- Adicionar um listener de mensagem (postMessage) caso o Asaas suporte ou verificar se o redirecionamento de sucesso (`/plano?checkout=sucesso`) pode ser detectado dentro do iframe para fechar o modal.

## Detalhes Técnicos
- **Sem nova aba**: Remover `window.open` ou `window.location.href` para cartão.
- **Assinatura Recorrente**: Preservar o uso do endpoint `/subscriptions` do Asaas que já lida com a recorrência.
- **Feedback visual**: Loader claro durante o processamento do cartão.

O Pix não sofrerá nenhuma alteração.
