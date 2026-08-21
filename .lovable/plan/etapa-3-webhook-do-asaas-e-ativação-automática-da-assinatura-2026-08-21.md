# Etapa 3 — Webhook do Asaas e ativação automática da assinatura (Sandbox)

Tudo continua em Sandbox: `ASAAS_ENV` não muda, nenhuma chave de produção, nenhum webhook de produção.

## 1. Rota do webhook

Nova rota `POST /api/public/asaas-webhook` (`src/routes/api/public/asaas-webhook.ts`).

- Lê o corpo cru, valida o header `asaas-access-token` contra o secret `ASAAS_WEBHOOK_TOKEN` com comparação de tempo constante. Sem token válido → `401`, sem processar e sem gravar nada.
- Token e chave de API nunca aparecem em log, resposta ou payload salvo.
- Toda a lógica pesada fica em `src/lib/asaas-webhook.server.ts`; a rota só valida, chama e responde.

## 2. Idempotência

- `event.id` (ou `id` do payload) é gravado em `asaas_webhook_eventos` com `INSERT` que depende do índice único `event_id`.
- Conflito de unicidade = evento repetido: responde `200 já processado`, sem mutação.
- Payload salvo já sanitizado (removidos dados de cartão, tokens, links de fatura e campos pessoais desnecessários).
- Ao fim: preenche `processado_em`; em falha, grava `erro` (mensagem curta, sem dados sensíveis) e responde `200` para o Asaas não repetir infinitamente eventos irrecuperáveis (salvo falha de infraestrutura, que devolve `500` para permitir retentativa).

## 3. Como a organização é identificada

Nesta ordem, sempre validando contra o banco:

1. `externalReference` do checkout/cobrança/assinatura — só aceito se for um UUID que exista em `organizations`;
2. `subscriptions.provedor_assinatura_id` = id da assinatura do evento;
3. `subscriptions.provedor_cliente_id` = id do customer do evento.

Sem correspondência: evento fica gravado com `erro = "organizacao_nao_localizada"` e a resposta não revela nada.

## 4. Eventos tratados

Antes de codar, os nomes exatos são reconferidos na documentação atual do Asaas.

Pagamento: `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_DELETED`, `PAYMENT_REFUNDED`.
Assinatura: `SUBSCRIPTION_CREATED`, `SUBSCRIPTION_UPDATED`, `SUBSCRIPTION_INACTIVATED`, `SUBSCRIPTION_DELETED`.
Qualquer outro evento: gravado, respondido com `200`, sem mutação.

### Pagamento confirmado/recebido

- Plano vem do `externalReference` do item (`<org>:<plano>`) ou da descrição da assinatura, sempre validado contra `basico | profissional | premium`.
- O valor recebido é conferido com `valorDoPlano()`. Divergência → evento marcado com erro e **nenhuma** ativação.
- Insere em `assinatura_pagamentos` com `provedor_pagamento_id` (índice único impede receita duplicada).
- Atualiza `subscriptions`: `status='ativa'`, `plano` = plano pago, `valor_mensal` = preço do servidor, `status_pagamento='confirmado'`, `ultimo_pagamento_em`, `metodo_pagamento` (quando o Asaas informar), `provedor='asaas'`, `provedor_assinatura_id` quando válido, `data_inicio` na primeira ativação, e `data_vencimento`/`proxima_cobranca` a partir das datas absolutas do Asaas (`dueDate`/`nextDueDate`) — nunca "vencimento + 1 mês".
- Encerra o teste Premium automaticamente: sai de `teste` para `ativa` no plano realmente pago, e as permissões passam a seguir esse plano.
- Registra a ação em `subscription_history`.

### Vencido, excluído e estorno

- `PAYMENT_OVERDUE`: só `status_pagamento='vencido'`; o acesso continua durante a carência.
- `PAYMENT_DELETED`: histórico + `status_pagamento` coerente; nada é apagado.
- `PAYMENT_REFUNDED`: pagamento marcado como estornado (a linha permanece), histórico registrado, e o bloqueio só ocorre se não houver outra cobrança confirmada cobrindo o período.

### Eventos de assinatura

Salvam/atualizam `provedor_assinatura_id`. Inativação/exclusão só mudam o status quando representam encerramento real, sempre com histórico e sem apagar dados.

## 5. Carência de 3 dias

Migração:

- `plano_efetivo()` passa a considerar vencido além da carência: com `status_pagamento='vencido'` e `data_vencimento + 3 dias < hoje`, o plano efetivo some (acesso bloqueado); dentro dos 3 dias o acesso continua normal.
- Nova função `sincronizar_vencimento_assinatura(_org)` (SECURITY DEFINER, idempotente) grava `status='vencida'` e o histórico quando a carência estoura. É chamada pelo webhook e pela leitura do contexto de acesso, então não depende de agendador.

## 6. Tela `/plano`

Passa a mostrar o estado real: pagamento pendente, confirmado, vencido (com aviso e dias restantes de carência), assinatura ativa, vencida e cancelada. `checkout=sucesso` continua sendo apenas "Pagamento em processamento", nunca confirmação.

## 7. Painel `/assinantes`

Acrescenta, sem remover nenhuma ação existente: status do pagamento, método de pagamento, ID do cliente Asaas, ID da assinatura Asaas, último pagamento e origem (Asaas ou manual).

## Detalhes técnicos

- Arquivos novos: `src/routes/api/public/asaas-webhook.ts`, `src/lib/asaas-webhook.server.ts`.
- Alterados: `src/routes/plano.tsx`, `src/routes/assinantes.tsx`, `src/lib/assinaturas.functions.ts` (status de pagamento no contexto e no painel), migração SQL da carência.
- Escritas do webhook usam o cliente administrativo apenas depois da validação do token, carregado dentro do handler.
- URL do webhook para cadastrar no Sandbox: `https://project--14cfc05c-f8db-452a-87d5-334481740b77-dev.lovable.app/api/public/asaas-webhook` (preview) e a equivalente publicada.
