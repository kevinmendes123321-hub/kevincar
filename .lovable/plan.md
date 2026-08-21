# Auditoria — Integração Asaas (Sandbox) no Gestor Pro

Somente relatório. Nenhuma migration, função ou alteração de banco foi feita.

## 1. O que já existe (e será reaproveitado)

**subscriptions** (1 linha por organização) já tem:
`organization_id`, `plano` (basico/profissional/premium), `status` (teste/ativa/vencida/suspensa/cancelada), `valor_mensal`, `data_inicio`, `data_vencimento`, `proxima_cobranca`, `teste_fim`, `observacoes`, e — muito relevante — **`provedor`, `provedor_assinatura_id`, `provedor_cliente_id`** (já preparados para gateway, hoje não usados).

**subscription_history**: `acao`, `plano_anterior/novo`, `status_anterior/novo`, `detalhes`, `admin_user_id`, `admin_email`, `created_at`. Serve como trilha de auditoria do webhook.

**assinatura_pagamentos**: `valor`, `data_pagamento`, `competencia`, `plano`, `forma`, `observacao`, `registrado_por`. Hoje é preenchida manualmente pelo Super Admin e alimenta a receita do mês em `/assinantes`. Pode receber os pagamentos confirmados pelo Asaas automaticamente.

**organizations**: `nome`, `responsavel`, `email`, `telefone`, `cnpj_digitos`, `cpf_digitos`, `documento_tipo` — exatamente os dados que o Asaas exige para criar um customer (nome, e-mail, cpfCnpj, telefone).

**Regra de acesso já pronta**: `plano_efetivo()` (teste válido = premium, ativa = plano contratado, resto = nada) + `org_tem_recurso()` + `org_ativa()` nas RLS. **Nada disso precisa mudar**: basta o webhook escrever `status`/`plano` corretos e o acesso se ajusta sozinho.

**Fluxo atual de cadastro** (`onboarding.functions.ts`): cria usuário → organização → membro owner → `subscriptions` com `status='teste'`, `plano='basico'`, `valor_mensal=0`, `teste_fim = hoje+3` → registra em `subscription_history`. O teste vale como Premium via `plano_efetivo`.

**Ações administrativas existentes** (`assinaturas.functions.ts`, todas exigindo super admin): `acaoAssinatura` (ativar/suspender/cancelar/renovar +N meses), `editarAssinante`, `arquivarAssinante`, `registrarPagamento`. A lógica de renovação (`somarMeses`, atualiza `data_vencimento` + `proxima_cobranca` + status ativa) é exatamente o que o webhook de pagamento confirmado deve reutilizar.

**Não existe hoje**: nenhuma integração de pagamento, nenhuma rota `src/routes/api/`, nenhum secret de gateway, nenhum campo de valor de plano no código do backend (preços só na landing).

## 2. O que falta (campos novos)

Reaproveitando os campos de provedor, o mínimo necessário é:

Em `subscriptions`:
- `provedor` = `'asaas'`, `provedor_cliente_id` = customer id, `provedor_assinatura_id` = subscription id — **já existem**.
- Novos: `metodo_pagamento` (`CREDIT_CARD` | `PIX` | `BOLETO`), `status_pagamento` (pendente/confirmado/vencido/falhou), `ultimo_pagamento_em` (date), `cancelada_em` (timestamptz, opcional — hoje só existe status).

Em `assinatura_pagamentos`:
- `provedor_pagamento_id` (id da cobrança no Asaas) com **UNIQUE** — é a chave de idempotência natural.
- `status` da cobrança (opcional; hoje a tabela só guarda pagamento efetivado).

Nova tabela (recomendada) `asaas_webhook_eventos`: `event_id` (UNIQUE), `evento`, `payload jsonb`, `recebido_em`, `processado_em`, `erro`. Garante idempotência e permite reprocessar.

Não é preciso guardar `asaas_payment_id` em `subscriptions` — ele pertence à linha de pagamento.

Tabela de preços: hoje os valores (39,90 / 69,90 / 99,90) só existem na landing. Deve virar uma constante compartilhada no servidor para não divergir do valor cobrado.

## 3. Onde o Asaas entra no cadastro

O fluxo atual não muda:

```text
criar conta -> org + owner + subscriptions(teste, teste_fim=+3d)  [inalterado]
       |
       v
usuário escolhe plano (tela nova "Assinar")
       |
       v
backend: garante customer no Asaas (usa organizations.email/cpf_digitos/cnpj_digitos)
         cria assinatura recorrente -> salva provedor_* em subscriptions
         status continua 'teste' até o primeiro pagamento confirmar
       |
       v
webhook PAYMENT_CONFIRMED/RECEIVED -> status='ativa', plano=escolhido,
         valor_mensal, data_vencimento/proxima_cobranca = nextDueDate,
         insere assinatura_pagamentos + subscription_history
```

O upgrade/downgrade de quem já paga segue o mesmo caminho (atualizar a assinatura no Asaas em vez de criar).

## 4. Cobrança recorrente — opção recomendada

Asaas tem dois caminhos:
- **`POST /v3/subscriptions` com dados de cartão** — exige capturar o cartão no seu frontend (PCI, risco alto). Descartar.
- **Checkout/link hospedado do Asaas** (ou assinatura criada pela API com `billingType` e o cliente pagando na fatura hospedada `invoiceUrl`) — o cartão nunca toca o Gestor Pro. **Recomendado.**

Recomendação: criar a assinatura pela API (define ciclo `MONTHLY`, valor, `nextDueDate`) e redirecionar o cliente para a `invoiceUrl` da primeira cobrança. A recorrência fica sob controle do Asaas; nosso sistema só reage a webhooks.

## 5. Cartão x Pix

- **Cartão de crédito**: recorrência real. Após a primeira tokenização feita na página do Asaas, as próximas mensalidades são cobradas automaticamente. Renovação silenciosa via webhook.
- **Pix**: não existe débito automático. A assinatura gera uma nova cobrança Pix a cada mês e o cliente precisa pagar manualmente. É preciso notificar (e-mail/WhatsApp) e tolerar atraso.
- `billingType: UNDEFINED` deixa o cliente escolher entre Pix/boleto/cartão na fatura — bom para o lançamento.

Consequência prática: para Pix, `status_pagamento='pendente'` até o webhook confirmar, e a suspensão por vencimento precisa de carência.

## 6. Webhook

Uma única rota pública: `src/routes/api/public/asaas-webhook.ts` (POST). Não é edge function do Supabase — o padrão do projeto é rota TanStack.

Eventos a tratar: `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_DELETED`, `PAYMENT_REFUNDED`, `PAYMENT_CREATED` (opcional), `SUBSCRIPTION_CREATED`, `SUBSCRIPTION_UPDATED`, `SUBSCRIPTION_DELETED`. Os nomes exatos devem ser reconferidos na doc vigente do Asaas antes de codar; eventos desconhecidos devem ser apenas registrados e respondidos com 200.

Autenticação: o Asaas envia o header `asaas-access-token` com um valor que nós definimos no painel — comparar com um secret. Sem assinatura HMAC, então o token é a única barreira; responder 401 se não bater.

## 7. Reação a cada evento

- **Pagamento confirmado/recebido**: localizar org por `provedor_assinatura_id` (fallback `provedor_cliente_id`) → `status='ativa'`, `plano` do plano pago, `valor_mensal`, `data_vencimento`/`proxima_cobranca` = próxima data → inserir em `assinatura_pagamentos` (idempotente) → `subscription_history` ação `pagamento`.
- **Vencido**: **não bloquear na hora**. O sistema já bloqueia quando `status` é `vencida`. Proposta: marcar `status_pagamento='vencido'` imediatamente e só mudar `status` para `vencida` após carência (ex.: 3 dias) — coerente com Pix manual.
- **Cancelamento pelo cliente / assinatura excluída**: `status='cancelada'`, registrar histórico. Nada é apagado (regra já vigente: downgrade/cancelamento não apaga dados).
- **Cobrança falhou (cartão recusado)**: manter ativa, marcar `status_pagamento='falhou'`, deixar o Asaas retentar; só vencer no `PAYMENT_OVERDUE` + carência.
- **Estorno**: registrar histórico e reverter `status_pagamento`.

## 8. Segurança

Secrets no backend apenas: `ASAAS_API_KEY`, `ASAAS_ENV` (`sandbox`/`production`) e `ASAAS_WEBHOOK_TOKEN`. Base URL derivada do env: sandbox `https://api-sandbox.asaas.com/v3`, produção `https://api.asaas.com/v3`. Ler sempre dentro do `.handler()`, nunca em escopo de módulo, nunca com prefixo `VITE_`.

Riscos a mitigar: valor do plano vindo do frontend (deve vir de constante do servidor); webhook sem validação de token; usar `supabaseAdmin` no webhook (necessário, pois não há sessão) exige validar rigorosamente a origem; log de payload contendo dados pessoais — armazenar sem dados de cartão.

## 9. Idempotência

- UNIQUE em `asaas_webhook_eventos.event_id` → se já existe, responder 200 e sair.
- UNIQUE em `assinatura_pagamentos.provedor_pagamento_id` → o mesmo pagamento nunca entra duas vezes na receita.
- Renovação por **data absoluta** (`nextDueDate` vindo do Asaas), nunca `vencimento + 1 mês`, para que reprocessar não empurre a data.
- Escrita de status/plano é idempotente por natureza (set, não incremento).

## 10. Super Admin /assinantes

Já mostra: plano, status, vencimento, usuários, receita do mês, histórico, pagamentos, ações manuais (ativar/suspender/cancelar/renovar/registrar pagamento/arquivar).

Faltaria acrescentar: status de pagamento, forma de pagamento, ID do cliente e da assinatura Asaas (com link para o painel Asaas), origem do pagamento (manual x Asaas) e um indicador de webhook com erro. As ações manuais devem continuar existindo como escape hatch.

## Resumo de esforço

- **Migrations: 2** — (1) colunas novas em `subscriptions` + `assinatura_pagamentos` e tabela `asaas_webhook_eventos` com GRANTs/RLS; (2) ajustes finos após o primeiro teste real do webhook.
- **Rotas/funções de servidor: 1 rota pública** (webhook) + **1 arquivo de server functions** (`assinatura-asaas.functions.ts`: criar/garantir customer, criar assinatura, gerar link de pagamento, cancelar, sincronizar) + 1 módulo `.server.ts` com o cliente HTTP do Asaas. Nenhuma edge function Supabase.

## Ordem ideal de implementação

1. Secrets no backend + cliente HTTP do Asaas (sandbox) e constante de preços no servidor.
2. Migration das colunas/tabela de eventos.
3. Server function "assinar plano" (customer + subscription + link de pagamento).
4. Rota do webhook com validação de token e idempotência (só logando, sem alterar plano).
5. Ativar as mutações de plano no webhook (confirmado, vencido, cancelado).
6. Tela do cliente "Meu plano / Assinar".
7. Campos Asaas no painel `/assinantes`.
8. Regra de carência para vencimento e teste ponta a ponta no sandbox.

Aguardo aprovação antes de qualquer implementação.
