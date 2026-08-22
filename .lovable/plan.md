# Pix como forma de pagamento no Gestor Pro

## Auditoria — o que o Asaas suporta hoje

Consultei a documentação oficial atual do Asaas (docs.asaas.com, páginas de Checkout, Assinaturas, Pix Automático e Pix Recorrente).

1. **Checkout `RECURRENT` com cartão** — suportado e é exatamente o que já usamos: o pagador informa o cartão na página hospedada, o Asaas cria uma assinatura e cobra sozinho todo mês. Nenhuma mudança aqui.
2. **Checkout `RECURRENT` com Pix** — a documentação do checkout recorrente só apresenta `billingTypes: ["CREDIT_CARD"]`. Não há garantia documentada de que Pix dentro do checkout recorrente gere débito automático; o exemplo oficial de Pix no checkout usa `chargeTypes: ["DETACHED"]` (cobrança avulsa). Ou seja: **não podemos tratar Pix como cartão no mesmo checkout**.
3. **Assinatura com Pix (`POST /subscriptions`, `billingType: "PIX"`)** — suportado oficialmente. O Asaas **gera automaticamente** uma nova cobrança Pix a cada mês e notifica o cliente, mas **não debita sozinho**: o cliente paga cada QR Code manualmente. É recorrência de cobrança, não débito automático.
4. **Pix Automático** — existe (débito automático real via autorização prévia do pagador, "Jornada 3"), mas exige uma jornada própria: criar autorização, QR Code de autorização + primeiro pagamento, e a integração precisa criar cada cobrança seguinte por conta própria, com eventos de webhook exclusivos e retentativas. É um projeto à parte, precisa de habilitação/consentimento e muda o modelo de renovação.
5. **Pix Recorrente** (nome parecido) — é transferência Pix agendada de saída, **não serve** para cobrar cliente. Descartado.

**Pix pode renovar automaticamente?** Só com Pix Automático. Com assinatura Pix comum, a cobrança se repete sozinha, mas o pagamento é manual todo mês.

## Recomendação (mais segura)

- **Cartão** → mantém exatamente o fluxo atual (checkout `RECURRENT`, cobrança automática mensal).
- **Pix** → assinatura mensal via `POST /subscriptions` com `billingType: "PIX"`, e o usuário é levado à fatura Pix do mês (QR Code / `invoiceUrl`). Deixamos explícito na tela: *"O Asaas envia uma nova cobrança Pix todo mês; o pagamento precisa ser feito por você a cada renovação."*
- **Pix Automático fica fora deste bloco** (registro como possível evolução futura, depende de habilitação na conta).

## O que muda para o usuário em /plano

- Antes dos cartões de plano, um seletor de forma de pagamento: **Cartão de crédito (automático)** ou **Pix (renovação manual)**, com a diferença escrita em uma linha.
- Ao escolher Pix, um aviso curto e destacado logo abaixo do seletor: **"Pix não é débito automático. Todo mês o Asaas gera uma nova cobrança para você pagar."**
- Cartão: mesmo comportamento de hoje — redireciona para o checkout do Asaas.
- Pix: o botão "Assinar" cria a assinatura Pix e abre a fatura do Asaas com o QR Code; ao voltar, `/plano?checkout=sucesso` continua dizendo que o plano libera após confirmação.
- Dados de cobrança continuam obrigatórios antes de assinar, como já é hoje.

## Servidor

- `src/lib/assinatura-asaas.server.ts`: nova função `criarAssinaturaPix({ org, plano, clienteAsaas })` que chama `POST /subscriptions` com `customer`, `billingType: "PIX"`, `cycle: "MONTHLY"`, `nextDueDate` = hoje, `value` vindo **exclusivamente de `valorDoPlano(plano)`**, `description` de `descricaoDoPlano`, `externalReference` = `"<orgId>:<plano>"` (mesmo formato que o webhook já entende) e `callback.successUrl` apontando para `/plano?checkout=sucesso` na origem da requisição. Em seguida busca a primeira cobrança gerada (`GET /subscriptions/{id}/payments`) e devolve apenas a `invoiceUrl`.
- `src/lib/assinatura-asaas.functions.ts`: `criarCheckoutAssinatura` passa a aceitar `forma: "cartao" | "pix"` (validado por lista fixa; nada além disso vem do frontend). Cartão segue o caminho atual; Pix usa a nova função. **Assim que a assinatura Pix é criada, grava imediatamente `provedor_assinatura_id` (o id retornado pelo Asaas), `provedor: "asaas"` e `metodo_pagamento: "PIX"` em `subscriptions`** — antes de redirecionar o usuário, para que a conciliação e o webhook já encontrem o vínculo mesmo se o pagamento demorar. **Sem** mexer em `status`, `plano` ou datas: ativação continua só pelo webhook.
- Reaproveita `garantirClienteAsaas` (mesmo customer, sem duplicar).

## Webhook

Nenhuma mudança estrutural necessária. Ele já:

- aceita `PAYMENT_CONFIRMED` / `PAYMENT_RECEIVED` (Pix chega como `PAYMENT_RECEIVED`);
- identifica a organização e o plano pelo `externalReference` herdado da assinatura;
- confere o valor contra `valorDoPlano()` e recusa divergência;
- é idempotente por `provedor_pagamento_id`;
- grava `forma` a partir do `billingType`, então o painel de assinantes já mostrará "PIX".

Único ajuste: garantir que `metodo_pagamento` gravado no checkout não seja sobrescrito de forma inconsistente (o webhook continua sendo a fonte final). Sem migration, sem alteração de RLS.

## Impacto no fluxo atual

- Preços, planos, teste grátis, regras de acesso, carência de 3 dias e ativação por webhook: **inalterados**.
- Renovação Pix depende do cliente pagar; se não pagar, cai no fluxo de `PAYMENT_OVERDUE` que já existe (carência e suspensão), sem apagar dados.

## Resumo técnico

- Alterados: `src/lib/assinatura-asaas.server.ts`, `src/lib/assinatura-asaas.functions.ts`, `src/routes/plano.tsx`
- Migrations: nenhuma
- Segurança: valor sempre de `valorDoPlano()`, organização sempre pela sessão (owner), frontend envia apenas `plano` e `forma`
