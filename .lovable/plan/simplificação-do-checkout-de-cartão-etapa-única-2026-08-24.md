# Simplificação do Checkout de Cartão (Etapa Única)

O objetivo é transformar o checkout por cartão de crédito em uma etapa única, solicitando apenas os dados do cartão (nome, número, validade, CVV). Todos os outros dados (CEP, Endereço, CPF/CNPJ, E-mail, Telefone) serão recuperados automaticamente do cadastro da organização.

## Alterações Propostas

### 1. Componente `CartaoForm` (`src/components/cartao-form.tsx`)
- Remover visualmente os campos de CEP, Número de endereço e Telefone.
- Manter esses campos apenas no tipo `CartaoData` e no estado interno para envio ao backend, mas sem renderização.
- Ajustar o layout para focar exclusivamente nos dados do cartão.

### 2. Rota `Plano` (`src/routes/plano.tsx`)
- No método `escolherMetodo('cartao')`, garantir que se os dados de cobrança da organização estiverem incompletos, o usuário seja direcionado primeiro para a tela de "Dados da oficina" (que já existe como `etapaCheckout === "dados-basicos"`).
- Se os dados estiverem completos, abrir o modal de cartão diretamente.
- O componente `DadosCobranca` dentro do diálogo de checkout já lida com a exibição apenas do que falta, mas o objetivo é que o `CartaoForm` nem precise mais desses campos se os dados da org estiverem lá.

### 3. Server Functions (`src/lib/assinatura-asaas.functions.ts` & `assinatura-asaas.server.ts`)
- A função `confirmarPagamentoCartao` já recebe `CartaoData`.
- No backend (`assinatura-asaas.server.ts`), a função `processarPagamentoCartao` já utiliza o `pagador` (dados da organização) como fallback:
  ```typescript
  creditCardHolderInfo: {
    postalCode: (cartao.cep || pagador.postalCode || "").replace(/\D/g, ""),
    // ...
  }
  ```
- O plano é garantir que `garantirClienteAsaas` seja chamado com `exigeEndereco = true` antes do processamento, forçando a presença desses dados na organização.

### 4. Segurança
- O CVV não é armazenado no banco de dados.
- O processamento é feito via chamada segura ao Asaas.

## Plano de Ação

1.  **Modificar `src/components/cartao-form.tsx`**:
    *   Remover a renderização dos campos de endereço e telefone.
    *   Garantir que o `onSubmit` continue enviando os campos necessários (mesmo que vazios ou provenientes de props).
2.  **Ajustar `src/routes/plano.tsx`**:
    *   Refinar a lógica de transição para a etapa de cartão.
    *   Garantir que o botão "Confirmar assinatura" dentro do modal de cartão seja o gatilho final.
3.  **Verificar integração no backend**:
    *   Confirmar que `processarPagamentoCartao` em `src/lib/assinatura-asaas.server.ts` está corretamente priorizando os dados da organização quando os do formulário estiverem ausentes.

Nada foi alterado ainda. Esta é a fase de planejamento.
