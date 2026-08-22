# Correção: pagamento aprovado no Asaas não ativou a assinatura

## O que a investigação mostrou

- O site de produção (gestorprø.com / kevincar.lovable.app) e o webhook do Asaas usam **o mesmo banco** deste projeto (o bundle publicado aponta para ele, e todos os eventos de webhook estão gravados aqui).
- A organização `06b33d15-1ce9-4edc-bd27-5596c96eb735` (cliente Asaas "joao mendes sousa") **não existe neste banco** — nem em empresas, membros, assinaturas ou histórico. Ela foi criada no ambiente do Preview da branch `teste-asaas`, que roda com um banco separado.
- No Asaas há uma URL de webhook única, apontando para o domínio de produção. Por isso o pagamento feito no Preview foi cobrado corretamente, mas o aviso chegou ao banco errado e falhou com `organizacao_nao_localizada`.
- Há também uma fragilidade real de código, independente do ambiente: no checkout hospedado (cartão/assinatura), o Asaas envia o evento **sem `externalReference` no pagamento e sem `externalReference` na assinatura**. Hoje o webhook só sabe identificar a empresa pelo `externalReference` do pagamento (foi assim que o Pix de ontem funcionou, com `926bf35f…:basico`). O cliente `cus_000195530268` que pagou também ficou **sem** referência, embora exista um cliente irmão com a referência correta — ou seja, o checkout hospedado criou um cliente duplicado sem vínculo.

## Objetivo

1. Fazer o webhook identificar a empresa mesmo quando o pagamento vier sem referência.
2. Evitar clientes duplicados sem vínculo no Asaas.
3. Separar o ambiente de teste do de produção, para que um pagamento de Preview não caia no banco de produção.
4. Reconciliar manualmente a cobrança já paga, sem cobrar de novo.

## Etapas

### 1. Identificação em cascata no webhook (banco de produção)
Ao receber um evento, tentar nesta ordem, parando na primeira que resolver:
1. `externalReference` do pagamento (comportamento atual).
2. `externalReference` da assinatura, buscada na API do Asaas pelo `subscription` do evento.
3. `externalReference` do cliente, buscado na API pelo `customer` do evento.
4. Empresa cujo `provedor_cliente_id` ou `provedor_assinatura_id` já esteja gravado na tabela de assinaturas.
5. CPF/CNPJ do cliente no Asaas comparado com o documento da empresa (comparação por dígitos).

Se nada resolver, continuar gravando o evento com o motivo da falha (como hoje), sem lançar erro para o Asaas.

Mantém a idempotência atual por `event_id`: reprocessar o mesmo evento não duplica nada.

### 2. Sempre enviar referência no checkout hospedado
- Enviar `externalReference` também na criação da assinatura e do cliente, não só do pagamento.
- Reaproveitar o cliente Asaas já vinculado à empresa (pelo `provedor_cliente_id` salvo) em vez de criar um novo a cada tentativa, eliminando os duplicados.

### 3. Separar ambientes
- Um pagamento feito no Preview deve usar credenciais de sandbox e um webhook próprio, ou o webhook de produção deve ignorar/registrar eventos cuja empresa não pertença ao seu banco (já é o comportamento, mas com log explícito de "evento de outro ambiente").
- Definir com você: manter o Preview em sandbox do Asaas (recomendado) ou apontar o Preview para o banco de produção.

### 4. Reconciliação do pagamento existente
Ferramenta de administração (tela de assinantes, só para super admin) para:
- listar eventos de webhook não processados;
- escolher a empresa correta e vincular `provedor_cliente_id` / `provedor_assinatura_id`;
- reprocessar o evento, ativando a assinatura com a data de vencimento correta.

Para a cobrança de hoje (`pay_57hqxllqrk7ibx42`, R$ 39,90, confirmada): como a empresa correspondente vive no banco da branch `teste-asaas`, a reconciliação precisa ser feita nesse ambiente, ou a assinatura vinculada a uma empresa equivalente aqui — decisão sua. Nenhuma cobrança nova será criada em nenhum dos casos.

## Detalhes técnicos

- `src/lib/asaas-webhook.server.ts`: função `resolverOrganizacao` com a cascata da etapa 1; consultas à API do Asaas via o cliente já existente em `src/lib/asaas.server.ts` (endpoints `GET /subscriptions/{id}` e `GET /customers/{id}`).
- `src/routes/api/public/asaas-webhook.ts`: sem mudança de contrato; segue validando o token e respondendo 200 sempre.
- `src/lib/assinatura-asaas.functions.ts` e `src/lib/checkout-pix.server.ts`: incluir `externalReference` no cliente e na assinatura; reutilizar `provedor_cliente_id`.
- `src/routes/assinantes.tsx`: painel de eventos pendentes + ação de vincular/reprocessar (server function protegida por `is_super_admin`).
- Banco: nenhuma alteração de schema necessária; apenas escrita em `subscriptions` / `assinatura_pagamentos` durante a reconciliação.
