# Correção do Fluxo de Checkout Pix (Remoção de Endereço Obrigatório)

Investigar por que a mensagem de erro de endereço incompleto ainda está aparecendo no checkout Pix, mesmo após as alterações anteriores, e garantir que o fluxo seja verdadeiramente simplificado.

## Diagnóstico Identificado
- O erro mostrado no print (`image-49.png`) vem de uma validação que acontece *antes* da geração do Pix ou Cartão.
- No `src/routes/plano.tsx`, o componente `DadosCobranca` é renderizado dentro do modal. 
- O backend (`src/lib/assinatura-asaas.server.ts`) foi ajustado para aceitar `exigeEndereco = false`, mas precisamos garantir que o frontend não bloqueie o envio ou exiba erros de campos que não são mais necessários para o Pix.

## Plano de Ação

### 1. Ajustar Lógica de Validação no Frontend
- **Arquivo:** `src/components/dados-cobranca.tsx`
- **Ação:** Refinar a função `enviar` para que, quando `apenasBasico` for true, ela não chame `validarCobranca(form)` (que valida endereço) e use apenas a validação manual dos campos básicos.

### 2. Ajustar Exibição de Erros
- **Arquivo:** `src/components/dados-cobranca.tsx`
- **Ação:** Garantir que o estado `erros` não contenha mensagens de campos de endereço quando `apenasBasico` estiver ativo.

### 3. Sincronizar com o Modal de Checkout
- **Arquivo:** `src/routes/plano.tsx`
- **Ação:** Garantir que a etapa de "metodo" não valide nada e que a etapa de preenchimento (se necessária) respeite a flag `apenasBasico` corretamente baseada no método escolhido (Pix vs Cartão).

## Verificação
- Iniciar checkout Pix.
- O formulário deve mostrar apenas Nome, CPF/CNPJ, Email e Telefone.
- Ao clicar em "Salvar e Continuar", o Pix deve ser gerado sem erros de CEP/Endereço.
- Iniciar checkout Cartão.
- O formulário deve mostrar todos os campos (incluindo endereço).
