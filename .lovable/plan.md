# Asaas Sandbox — Etapa 2: cliente + checkout recorrente

Gera o link de pagamento hospedado do Asaas. Nada de ativar plano automaticamente — isso fica para a Etapa 3 (webhook).

## Como vai funcionar para o usuário

Nova página **"Meu plano"** (`/plano`), no visual atual do sistema:
- Mostra a situação atual (teste Premium com dias restantes, plano ativo, vencido/suspenso).
- Três cartões: Básico R$ 39,90 · Profissional R$ 69,90 · Premium R$ 99,90, com os benefícios já usados hoje.
- Botão **Assinar** em cada plano → o servidor gera o checkout → o navegador é redirecionado para a página hospedada do Asaas (Sandbox), onde o cartão é digitado.
- Depois de pagar, o Asaas devolve o usuário para `/plano?checkout=sucesso`, que exibe "pagamento em processamento — o plano será liberado assim que a operadora confirmar". Nada muda no plano ainda.
- Acesso à página: item "Meu plano" no menu lateral, link no card de plano em Configurações, e botão na tela de bloqueio (assinatura vencida/teste encerrado), que hoje só oferece WhatsApp.

Somente o **proprietário** da empresa vê o botão Assinar (e o servidor confere isso de novo).

## Servidor

Novo `src/lib/assinatura-asaas.functions.ts` (server functions autenticadas por `requireSupabaseAuth`) + `src/lib/assinatura-asaas.server.ts` (lógica que toca no Asaas):

1. **Organização pela sessão**: nunca aceita `organization_id` do frontend; usa `organization_members` do usuário logado e exige papel `owner`.
2. **Customer no Asaas** (`garantirCliente`):
   - Se `subscriptions.provedor_cliente_id` já existir, reutiliza — não cria duplicado (confere no Asaas com `GET /customers/{id}`; só recria se o Asaas responder 404).
   - Senão, procura por CPF/CNPJ (`GET /customers?cpfCnpj=`) antes de criar, para não duplicar quem já existe na conta Asaas.
   - Se não achar, `POST /customers` com **nome, e-mail, telefone e CPF/CNPJ lidos da tabela `organizations`** (nunca do frontend), com `externalReference` = id da organização.
   - Grava `provedor = 'asaas'` e `provedor_cliente_id` em `subscriptions` (via cliente admin, depois de validar a sessão).
3. **Checkout recorrente** (`criarCheckoutPlano`): frontend envia só `basico | profissional | premium`; o valor vem de `valorDoPlano()` em `precos.server.ts`. Chamada `POST /checkouts` pelo `asaas.server.ts` com:
   - `chargeTypes: ["RECURRENT"]`, `subscription: { cycle: "MONTHLY", nextDueDate: hoje }`
   - `billingTypes: ["CREDIT_CARD"]` — a documentação atual do Asaas só garante recorrência automática no cartão; Pix no checkout recorrente não renova sozinho, então fica de fora nesta etapa (registro isso para decidirmos na Etapa 3).
   - `items`: um item com nome/descrição do plano e o valor do backend
   - `customerData` com os mesmos dados da organização (o Asaas reconcilia pelo CPF/CNPJ com o customer já criado)
   - `externalReference` = id da organização, `minutesToExpire: 60`
   - `callback.successUrl/cancelUrl/expiredUrl` apontando para `/plano?checkout=...` **na origem da própria requisição** (nunca uma URL vinda do frontend).
   - Retorna ao navegador **apenas** `{ url }` — o `link` do checkout. Nada de chave, id de API ou payload do Asaas.
4. **Persistência**: só `provedor` e `provedor_cliente_id`. `provedor_assinatura_id` fica nulo (o checkout ainda não é uma assinatura), `metodo_pagamento` nulo e `status_pagamento` intocado — nenhuma cobrança foi criada ainda. Nenhum ID é inventado.
5. **Teste grátis**: o `status` continua `teste`; criar checkout não altera plano, status nem datas.

## Segurança

Todas as chamadas passam pelo `asaas.server.ts` da Etapa 1 (arquivo `.server`, fora do bundle do navegador). O navegador nunca fala com o Asaas, nunca vê `ASAAS_API_KEY`/`ASAAS_WEBHOOK_TOKEN` e nunca envia valor em reais. Se os secrets faltarem, a resposta é "pagamento indisponível no momento", sem detalhes.

## Fora do escopo desta etapa

Webhook alterando assinatura, ativação/renovação/suspensão automática, tratamento de `PAYMENT_CONFIRMED`, Pix recorrente e produção. Tudo segue em Sandbox.

## Resumo técnico

- Novos: `src/lib/assinatura-asaas.server.ts`, `src/lib/assinatura-asaas.functions.ts`, `src/routes/plano.tsx`
- Alterados: `src/components/app-sidebar.tsx` (item de menu), `src/components/auth-gate.tsx` (botão na tela de bloqueio), `src/routes/configuracoes.tsx` (card "Plano e assinatura" com link)
- Migrations: nenhuma (a Etapa 1 já criou as colunas)
