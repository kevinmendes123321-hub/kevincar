# Asaas Sandbox — Etapa 1: base segura da integração

Nada de checkout, cliente, assinatura, botão "Assinar" ou mutação de plano por webhook nesta etapa. Só a fundação.

## 1. Secrets (você precisa cadastrar)

Hoje o projeto tem apenas `LOVABLE_API_KEY` — nenhum secret do Asaas existe. Ao aprovar, o sistema abrirá o formulário seguro de secrets do Lovable (no chat) para você colar os valores; nada vai para código, `.env` versionado ou frontend.

Nomes exatos:
- `ASAAS_API_KEY` — chave da conta **Sandbox** do Asaas (Asaas Sandbox > Configurações > Integrações > Chave de API).
- `ASAAS_WEBHOOK_TOKEN` — um valor forte inventado por você; o mesmo será colado no Asaas ao cadastrar o webhook (campo "Token de autenticação").
- `ASAAS_ENV` — não precisa cadastrar: o código assume `sandbox` por padrão e só usa produção se a variável existir com o valor `production`.

## 2. Cliente HTTP (novo arquivo `src/lib/asaas.server.ts`)

Módulo server-only (bloqueado no bundle do navegador pelo sufixo `.server`):
- Base URL escolhida por `ASAAS_ENV`: sandbox `https://api-sandbox.asaas.com/v3`, produção `https://api.asaas.com/v3`.
- `ASAAS_API_KEY` lida somente dentro das funções, nunca no escopo do módulo, nunca logada (mensagens de erro mostram só método, caminho e status).
- Header `access_token`, `Content-Type: application/json` e `User-Agent` do Gestor Pro.
- Timeout de 15s via `AbortSignal.timeout`, com erro claro.
- Tratamento uniforme: 2xx retorna JSON tipado; 4xx transforma o array `errors` do Asaas em mensagem legível; 5xx e timeout viram erro "serviço indisponível"; corpo não-JSON vira "resposta inválida do Asaas".
- Helpers genéricos `asaasGet/asaasPost/asaasDelete` e um `asaasConfigurado()` para checar se a chave existe — sem nenhuma chamada de cobrança.

## 3. Preços oficiais (novo arquivo `src/lib/precos.server.ts`)

Fonte única no servidor: básico 39,90 · profissional 69,90 · premium 99,90, com função `valorDoPlano(plano)`. O frontend só poderá mandar `basico | profissional | premium`; o valor nunca vem do cliente. Os textos da landing continuam como estão (nenhuma alteração visual).

## 4. Migration (1 migration)

Em `subscriptions` (só se ainda não existirem): `metodo_pagamento`, `status_pagamento`, `ultimo_pagamento_em`, `cancelada_em`. Os campos `provedor`, `provedor_cliente_id` e `provedor_assinatura_id` já existem e serão reaproveitados.

Em `assinatura_pagamentos`: `provedor_pagamento_id` e `status`, com índice UNIQUE parcial em `provedor_pagamento_id` (quando não nulo) — base da idempotência.

Nova tabela `asaas_webhook_eventos`: `id`, `event_id` (UNIQUE), `evento`, `payload jsonb`, `recebido_em`, `processado_em`, `erro`. RLS ativa; leitura apenas para o administrador geral (`is_super_admin`); gravação exclusiva do backend (service role). Usuário comum não enxerga nada.

## 5. Compatibilidade com o checkout recorrente hospedado

O cliente HTTP e os preços já ficam prontos para, na Etapa 2, criar customer + checkout hospedado com `chargeTypes: ["RECURRENT"]`, ciclo mensal e cartão/Pix — sem que dados de cartão passem pelo Gestor Pro.

## O que NÃO será feito agora

Checkout, criação de customer/assinatura, botão "Assinar", página "Meu plano", cobrança, cancelamento automático e webhook alterando assinaturas. Nenhuma cobrança será criada; tudo permanece em Sandbox.

## Resumo técnico

- Migration: 1
- Arquivos novos: `src/lib/asaas.server.ts`, `src/lib/precos.server.ts`
- Arquivos alterados: nenhum
- Secrets esperados: `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` (e opcionalmente `ASAAS_ENV`)
