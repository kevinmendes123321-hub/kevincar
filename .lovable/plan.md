# Checkout interno do Gestor Pro (Pix nativo)

Objetivo: pagar o Pix dentro do próprio Gestor Pro, em `/plano/checkout`, sem abrir a página hospedada do Asaas. Cartão continua no checkout hospedado até a auditoria de tokenização provar que dá para fazer interno com segurança.

## O que já existe hoje (verificado)

- `src/routes/plano.tsx` — escolha de plano, seletor Cartão/Pix e aviso do Pix; hoje redireciona para uma URL externa.
- `src/lib/assinatura-asaas.functions.ts` — `criarCheckoutAssinatura` (owner-only, organização pela sessão), `obterDadosCobranca`, `salvarDadosCobranca`.
- `src/lib/assinatura-asaas.server.ts` — `garantirClienteAsaas`, `criarCheckoutRecorrente` (cartão), `criarAssinaturaPix` (cria assinatura e só busca `invoiceUrl`).
- `src/lib/asaas.server.ts` — cliente HTTP com chave lida só no servidor.
- `src/lib/asaas-webhook.server.ts` — ativa o plano em `PAYMENT_RECEIVED`/`PAYMENT_CONFIRMED`, com idempotência e carência.
- `src/lib/precos.server.ts` — preços 39,90 / 69,90 / 99,90 no servidor.

Limitação atual: `criarAssinaturaPix` cria uma assinatura nova a cada clique e não busca o QR Code.

## Nova experiência

Rota `/plano/checkout?plano=basico|profissional|premium&forma=pix|cartao` (tema escuro, verde, cards atuais, responsiva) com:

- Resumo: Gestor Pro, plano, valor mensal, "cobrança mensal", forma escolhida, dados do responsável.
- Pix: QR Code (imagem oficial do Asaas), campo copia-e-cola, botão "Copiar Pix", vencimento, status "Aguardando pagamento", botão "Atualizar status" e verificação automática leve (a cada ~15s enquanto a aba estiver aberta).
- Aviso Pix: "O Pix não é débito automático. Todo mês uma nova cobrança será gerada para pagamento."
- Cartão: aviso "Cobrança mensal automática" + botão que abre o checkout hospedado (fluxo atual, intocado).
- Quando o webhook confirmar: tela vira "Pagamento confirmado" com botão "Ir para o sistema".

`/plano` passa a navegar para `/plano/checkout` em vez de mandar o usuário para fora.

## Como o Pix passa a funcionar

Server function nova `prepararPagamentoPix({ plano })` (owner-only), com esta ordem:

1. Garante o cliente Asaas (reaproveita `provedor_cliente_id`).
2. Reaproveita assinatura: se `subscriptions.provedor_assinatura_id` existir, consulta `GET /subscriptions/{id}`; se estiver `ACTIVE`, com `billingType: PIX` e valor igual ao do plano pedido, reutiliza. Nada de criar outra a cada clique.
3. Só cria (`POST /subscriptions`, `billingType: PIX`, `cycle: MONTHLY`, valor de `valorDoPlano`) quando não houver assinatura reaproveitável — e grava `provedor_assinatura_id` + `metodo_pagamento: PIX` na hora.
4. Busca a cobrança atual: `GET /subscriptions/{id}/payments` filtrando `PENDING`/`OVERDUE` (a mais recente).
5. Busca o QR Code oficial: `GET /payments/{cobrancaId}/pixQrCode` → `encodedImage` (base64 da imagem) + `payload` (copia-e-cola) + `expirationDate`.
6. Se a assinatura existe mas o QR ainda não foi gerado, faz nova tentativa de busca da cobrança/QR — nunca recria assinatura.

Server function `consultarStatusPagamento({})` devolve apenas `{ status, plano, ativo }` lendo `subscriptions` do banco (estado gravado pelo webhook) e, como reforço, o status da cobrança no Asaas. Ela nunca ativa plano: a ativação continua exclusivamente no webhook existente.

## Cartão / tokenização (regra da decisão)

Antes de qualquer campo de cartão dentro do app, verifico o que a conta permite. Regra já definida:

- Só implemento cartão interno se existir tokenização oficial em que os dados completos (número, validade, CVV) **não** trafeguem pelo nosso backend.
- O caminho documentado do Asaas (`POST /creditCard/tokenize` e `creditCardHolderInfo` em cobranças) recebe os dados completos via API server-side — ou seja, passariam pelo nosso backend. Nesse caso **não** implemento formulário interno agora e mantenho o botão "Pagar com cartão" apontando para o checkout hospedado atual.
- Nada de CVV, número, validade ou dados de cartão em banco, logs ou localStorage.

## Detalhes técnicos

- Arquivos novos: `src/routes/plano.checkout.tsx`, `src/lib/checkout-pix.server.ts` (chamadas Asaas de assinatura/cobrança/QR), funções novas em `src/lib/assinatura-asaas.functions.ts`.
- Arquivos alterados: `src/routes/plano.tsx` (navegar para o checkout interno), `src/lib/assinatura-asaas.server.ts` (reaproveitamento da assinatura Pix).
- Origem/URLs: continua tudo derivado de `origemDaRequisicao()` (host da própria requisição). Nenhum domínio fixo no código — trocar para o domínio próprio depois não exige mexer em arquivos.
- Preços sempre de `valorDoPlano()`; o navegador só manda o identificador do plano.
- Sem mudança em: webhook, regras de ativação, carência de 3 dias, teste Premium, preços, recursos, Super Admin, histórico, idempotência, RLS, banco.
- Ambiente permanece produção (`ASAAS_ENV=production`), secrets inalterados.

## Verificação ao final

Rodo o typecheck e valido a tela `/plano/checkout` (Pix com QR, copia-e-cola, status aguardando e atualização manual) na sessão real do proprietário, e informo: endpoint do QR Code, como a duplicidade é evitada, arquivos tocados, situação do cartão e confirmação de que o webhook segue como fonte de verdade.
