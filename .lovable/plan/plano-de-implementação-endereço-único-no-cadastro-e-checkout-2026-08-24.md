# Plano de Implementação: Endereço Único no Cadastro e Checkout

Mover a coleta de dados de endereço para o momento do cadastro da oficina e simplificar o checkout de assinatura, utilizando os dados já salvos.

## Etapas

### 1. Banco de Dados (Organizations)
- Garantir que a tabela `public.organizations` possua as colunas: `cep`, `endereco`, `endereco_numero`, `endereco_complemento`, `bairro`, `cidade`, `uf`.
- *Nota: As colunas já existem conforme verificado no `types.ts`.*

### 2. Cadastro da Oficina (Fluxo Criar Conta)
- **Local:** `src/routes/criar-conta.tsx`
- **Alteração:** Adicionar seção "Endereço da oficina" na Etapa 2.
- **Campos:** CEP (com máscara e busca automática via API), Número, Endereço, Bairro, Cidade, UF (Select), Complemento (opcional).
- **Lógica:** Ao digitar 8 dígitos no CEP, buscar via API `viacep.com.br`, preencher campos e focar no campo "Número".

### 3. Backend de Onboarding
- **Local:** `src/lib/onboarding.server.ts` e `src/lib/onboarding.functions.ts`
- **Alteração:** Atualizar o schema Zod e a função `registrarOficina` para validar e salvar os novos campos de endereço.

### 4. Simplificação do Checkout (Pix e Cartão)
- **Local:** `src/components/cartao-form.tsx` e `src/routes/plano.tsx`
- **Alteração:** Remover campos de endereço do formulário de cartão. Manter apenas Nome, Número, Validade e CVV. O campo Telefone será exibido apenas se não estiver no cadastro.
- **Backend Asaas:** Garantir que `processarPagamentoCartao` em `src/lib/assinatura-asaas.server.ts` utilize os dados de endereço da organização.

### 5. Edição em Configurações
- **Local:** `src/routes/configuracoes.tsx`
- **Alteração:** Adicionar uma nova aba ou seção dentro de "Geral" para permitir a edição do endereço da oficina.

### 6. Contas Antigas (Completar Cadastro)
- **Local:** `src/routes/plano.tsx`
- **Alteração:** Detectar se a organização do usuário não possui endereço completo. Se faltar, exibir um passo obrigatório "Complete os dados da oficina" antes de permitir o checkout.

## Detalhes Técnicos
- Utilizar `pg_advisory_xact_lock` no backend se necessário para evitar race conditions, embora para dados de endereço de uma única org o risco seja baixo.
- Garantir que a máscara de CEP no iOS não cause fechamento do teclado.
- Manter RLS e isolamento entre empresas.
