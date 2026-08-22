# Corrigir ativação da assinatura após pagamento aprovado no Asaas

## Auditoria (feita agora, só leitura)

**1. Quem recebe o webhook**
`POST /api/public/asaas-webhook` (`src/routes/api/public/asaas-webhook.ts`) valida o token e chama `processarWebhookAsaas()` em `src/lib/asaas-webhook.server.ts`.

**2. Qual tabela é atualizada**
`subscriptions` (status/plano/datas), mais `assinatura_pagamentos` (receita), `subscription_history` (histórico) e `asaas_webhook_eventos` (idempotência por `event_id`, índice único).

**3. Qual campo liga a cobrança do Asaas à empresa**
Nesta ordem: `externalReference` no formato `<org_id>:<plano>`, depois `subscriptions.provedor_assinatura_id` e `subscriptions.provedor_cliente_id`.

**4. Por que o pagamento confirmado não ativou nada**
O webhook está funcionando: o evento chegou e foi registrado às 16:31 de hoje (`PAYMENT_CONFIRMED`, cobrança `pay_57hqxllqrk7ibx42`, R$ 39,90, cartão) — mas ficou marcado com `erro = organizacao_nao_localizada`. Motivos confirmados na API do Asaas:

- O checkout hospedado (cartão) criou um **cliente novo** `cus_000195530268` **sem `externalReference`**, duplicando o cliente `cus_000195529850` (mesmo nome/CPF) que tinha a referência correta.
- A assinatura gerada pelo checkout (`sub_hm0wtcmt8pvrp6f8`) também veio **sem `externalReference`** e sem descrição, e a cobrança herdou isso.
- No fluxo do cartão, o sistema só grava `provedor_cliente_id` quando já existe linha em `subscriptions`; `provedor_assinatura_id` nunca é gravado (só o Pix grava). Ou seja: nenhuma das três chaves de ligação existia.

**Vínculo que está faltando (impede a reconciliação agora)**
A referência do cliente `cus_000195529850` aponta para a empresa `06b33d15-1ce9-4edc-bd27-5596c96eb735`, e **essa empresa não existe no banco deste projeto** (aqui há 12 empresas, a mais recente criada às 03:16 de hoje; o mesmo vale para `04f08e4a-258b-43e6-a1d5-59ab685890b8`). Isso indica que o site que gerou o pagamento está conectado a **outro banco** (o Supabase próprio da migração), enquanto o webhook do Asaas aponta para o app ligado a este banco. Não vou associar por tentativa.

## Correção proposta

### Passo 1 — Confirmar para qual banco o site de produção aponta
Verificar quais variáveis de Supabase o domínio em produção está usando e onde a empresa `06b33d15…` existe. Sem isso, qualquer ativação seria feita na base errada. Resultado reportado antes de continuar.

### Passo 2 — Endurecer a identificação da empresa no webhook
Em `src/lib/asaas-webhook.server.ts`, quando não houver `externalReference` na cobrança, tentar nesta ordem (tudo validado contra o banco, sem chute):
1. `externalReference` da assinatura consultada no Asaas;
2. `externalReference` do **cliente** consultado no Asaas (`/customers/<id>`);
3. CPF/CNPJ do cliente do Asaas comparado com `organizations.cpf_digitos` / `cnpj_digitos` — só aceito se houver **exatamente uma** empresa correspondente.

Se nada bater, continua gravando `organizacao_nao_localizada` (nunca associa por aproximação).

Plano da cobrança: se o `externalReference` não trouxer, deduzir pelo **valor exato** do plano (`valorDoPlano`) — só aceito quando um único plano bate com o valor; caso contrário, `plano_nao_identificado`.

### Passo 3 — Gravar as chaves de ligação no cartão também
No fluxo de checkout hospedado (`src/lib/assinatura-asaas.functions.ts` / `assinatura-asaas.server.ts`): enviar `externalReference` do cliente também no `customerData` do checkout e, ao identificar a empresa no webhook, gravar `provedor_cliente_id` e `provedor_assinatura_id` na assinatura. Assim a segunda cobrança do mês já é reconhecida sem depender de nada externo.

### Passo 4 — Reprocessar o pagamento já pago (sem cobrar de novo)
Nova ação de reconciliação no painel `/assinantes` (somente super admin): informa o ID da cobrança do Asaas, o sistema lê a cobrança em modo leitura, identifica a empresa pelas regras do Passo 2 e aplica exatamente o mesmo caminho do webhook (`assinatura_pagamentos` + `subscriptions` ativa + `subscription_history`). Nada de nova cobrança, nada de dado inventado.

Idempotência preservada: `assinatura_pagamentos.provedor_pagamento_id` é único, `asaas_webhook_eventos.event_id` é único, e a assinatura é atualizada (nunca duplicada).

### Passo 5 — Verificação
Após a reconciliação, a conta correta deve mostrar em "Meu plano": plano Básico, status ativo, próxima cobrança 22/09/2026, e os recursos liberados.

## Fora do escopo
Sem alteração de Dashboard, RLS, estrutura de banco, DNS, Vercel, ordens, clientes, veículos ou dados de outras empresas.
