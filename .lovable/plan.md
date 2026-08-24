# Plano de Simplificação do Checkout Pix

Simplificar o fluxo de checkout Pix para gerar o QR Code instantaneamente se os dados básicos (Nome, CPF/CNPJ, Email, Telefone) já estiverem cadastrados, removendo a necessidade de preenchimento manual de endereço para esta modalidade.

## Alterações

### 1. Backend: Flexibilidade na Validação (Server Side)
- **Arquivo:** `src/lib/assinatura-asaas.server.ts`
- **Ação:** Ajustar `dadosDoPagador` para tratar o endereço como opcional quando `exigeEndereco` for falso. Garantir que campos de endereço vazios sejam enviados como `undefined` para o Asaas (não sobrescrever dados existentes com strings vazias).

### 2. Frontend: Fluxo Inteligente no Modal de Checkout
- **Arquivo:** `src/routes/plano.tsx`
- **Ação:**
    - Ao escolher "Pix", verificar se os dados básicos da organização estão completos.
    - Se sim, chamar `prepararPagamentoPix` imediatamente e exibir o QR Code.
    - Se não (erro "Dados obrigatórios faltando"), exibir um formulário simplificado contendo **apenas** os campos faltantes (Nome, Documento, Email ou Telefone), sem campos de endereço.
    - Manter o fluxo de Cartão de Crédito exigindo endereço completo.

### 3. Componente de Dados de Cobrança
- **Arquivo:** `src/components/dados-cobranca.tsx`
- **Ação:** Garantir que o componente suporte a exibição apenas dos dados básicos se o contexto for Pix, ou permitir que o usuário salve apenas o básico para prosseguir.

## Detalhes Técnicos
- O Asaas não exige endereço para gerar cobranças Pix, apenas Nome e CPF/CNPJ.
- Utilizaremos o erro disparado por `dadosDoPagador` no backend para identificar se faltam dados básicos.
- Se o usuário precisar preencher algo, faremos isso dentro do modal de checkout para não tirar o usuário do fluxo.

## Verificação
- Testar geração de Pix com empresa que tem apenas Nome/CPF.
- Verificar se o Cartão continua exigindo CEP/Endereço.
- Validar se o modal fecha e recarrega o status após o pagamento (via webhook/polling existente).
