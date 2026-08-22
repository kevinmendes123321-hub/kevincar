# Etapas 1, 2 e 3 — escopo antes da implementação

Nada será alterado no banco (sem migração, sem novas colunas), nas 159 ordens, em clientes/veículos/organizações, e nenhuma cobrança nova será criada. O pagamento `pay_57hqxllqrk7ibx42` não será reconciliado nesta etapa. Idempotência por `event_id` preservada.

## Arquivos que serão alterados

| Arquivo | O que muda |
|---|---|
| `src/lib/asaas-webhook.server.ts` | Nova função `resolverOrganizacao` com a cascata de identificação; o processamento passa a usá-la no lugar da leitura direta do `externalReference` do pagamento. Falha continua gravando o motivo no evento e respondendo 200. |
| `src/lib/assinatura-asaas.server.ts` | `garantirClienteAsaas` passa a enviar `externalReference` (id da empresa) ao criar **e** ao atualizar o cliente; a busca por cliente existente prioriza o `provedor_cliente_id` salvo, evitando criar duplicados. Criação de assinatura (`POST /subscriptions`) passa a enviar `externalReference`. |
| `src/lib/assinatura-asaas.functions.ts` | Grava/reaproveita `provedor_cliente_id` e `provedor_assinatura_id` também no fluxo de checkout hospedado (hoje só o Pix grava de forma completa). |
| `src/lib/checkout-pix.server.ts` | Envia `externalReference` também na assinatura e reaproveita a assinatura/cliente existentes. |
| `src/lib/asaas.server.ts` | Deixa explícito o ambiente em uso e expõe um sinalizador (`ehProducao`) usado pelo webhook e pelo checkout para bloquear cruzamento de ambientes. |
| `src/routes/api/public/asaas-webhook.ts` | Sem mudança de contrato; apenas passa a registrar o ambiente do evento e ignora (com log "evento de outro ambiente") o que não pertencer ao ambiente atual. |

Sem alteração em rotas de UI nesta etapa.

## Cascata de identificação (etapa 1)

1. `externalReference` do pagamento (`orgId` ou `orgId:plano`).
2. `externalReference` da assinatura (`GET /subscriptions/{id}`).
3. `externalReference` do cliente (`GET /customers/{id}`).
4. Empresa cuja assinatura já tenha `provedor_assinatura_id` ou `provedor_cliente_id` igual ao do evento.
5. CPF/CNPJ do cliente comparado por dígitos com `cnpj_digitos` / `cpf_digitos` — **só aceita quando houver exatamente uma correspondência**; havendo zero ou mais de uma, falha com motivo registrado.

Toda referência resolvida é validada contra `organizations` antes de qualquer escrita.

## Variáveis de ambiente a ajustar

| Variável | Preview | Production |
|---|---|---|
| `ASAAS_ENV` | `sandbox` (ou ausente — o padrão já é sandbox) | `production` |
| `ASAAS_API_KEY` | chave **de sandbox** do Asaas | chave de produção (a atual) |
| `ASAAS_WEBHOOK_TOKEN` | token distinto, do webhook de sandbox | token atual, do webhook de produção |

Ajuste necessário no painel do Asaas (feito por você, não por mim):
- Conta **produção**: manter o webhook apontando somente para `https://xn--gestorpr-d5a.com/api/public/asaas-webhook`.
- Conta **sandbox**: cadastrar o webhook para a URL do Preview (`https://project--14cfc05c-f8db-452a-87d5-334481740b77-dev.lovable.app/api/public/asaas-webhook`), com o token de sandbox.

Efeito prático: pagamentos feitos no Preview passam a ser sandbox (dinheiro nenhum sai) e seus eventos nunca chegam ao banco de produção. Se ainda assim chegar um evento de produção enquanto o app roda em sandbox (ou vice-versa), ele é registrado e ignorado em vez de tentar ativar plano.

## Confirmações necessárias antes de eu implementar

- Você tem a chave de sandbox do Asaas para colocar no Preview? Se não, eu implemento o código e deixo o Preview sem chave (checkout desabilitado lá) até você gerar.
- Confirmar que o webhook de produção no Asaas continua com a URL/token atuais (não vou tocar nele).
