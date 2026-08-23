# Teste Real de R$ 1,00 no Asaas — Confirmação do Ambiente de Produção

## Objetivo
Confirmar, com um pagamento real de R$ 1,00, que o Asaas está corretamente vinculado em **produção** e que o dinheiro cai na conta normal — ativando a assinatura automaticamente pelo webhook.

## Contexto verificado
- Integração Asaas completa: checkout (cartão + Pix), webhook com validação de token, idempotência e ativação automática de assinatura.
- As 3 variáveis existem no ambiente: `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_ENV`.
- Já existe **1 pagamento real** registrado (Básico, R$ 39,90, confirmado em 2026-08-21).
- O preço do plano **Básico já está em R$ 1,00** em `src/lib/precos.server.ts` e `src/lib/vendas.ts` (ajuste temporário da tarefa anterior), com selo "TESTE REAL" na tela de planos.

## Decisão crítica
O dinheiro só cai na conta normal se `ASAAS_ENV=production` **e** a `ASAAS_API_KEY` for a chave de produção. Não consigo ler o valor do secret (fica criptografado). O teste de R$ 1,00 resolve essa dúvida na prática.

## Passos

### 1. Pré-verificação (sem código)
- Confirmar no painel do Asaas que `ASAAS_ENV` está como `production` e que `ASAAS_API_KEY` é a chave de produção.
- Confirmar que o webhook do Asaas aponta para `/api/public/asaas-webhook` com o mesmo `ASAAS_WEBHOOK_TOKEN` do ambiente.

### 2. Executar o teste real (fluxo já pronto)
- Entrar em **Meu plano** (`/plano`).
- Preencher os dados de cobrança (responsável, documento, endereço).
- Escolher o plano **Básico (R$ 1,00 — selo TESTE REAL)**.
- Pagar via **Pix** (QR Code / copia-e-cola) ou **Cartão** (página segura do Asaas).
- O webhook valida o token, confere o valor (R$ 1,00 contra `valorDoPlano("basico")`), registra o pagamento em `assinatura_pagamentos` e ativa a assinatura como `ativa`.

### 3. Conferência do resultado
- No Asaas (conta real): confirmar que o R$ 1,00 aparece no saldo.
- No sistema: `/plano` mostra "Assinatura ativa · Plano Básico".
- No banco: nova linha em `assinatura_pagamentos` com `status=confirmado` e `valor=1.00`, e `subscriptions.status=ativa`.

### 4. Reversão com um comando (quando você pedir)
Reverter o Básico para o valor original (R$ 39,90) em **dois arquivos**:
- `src/lib/precos.server.ts` → `basico: 1.0` de volta para `39.9`
- `src/lib/vendas.ts` → `preco: 1.0` de volta para `39.9`

E remover o selo "TESTE REAL" em `src/routes/plano.tsx`.

Nenhuma migração de banco é necessária. Nenhum dado é apagado.

## Observação
- O código já escolhe o ambiente sozinho via `asaasAmbiente()` — não há mudança de código necessária para o teste.
- Se, após pagar R$ 1,00, o valor **não** aparecer na conta real, o ambiente está em `sandbox` e precisaremos corrigir `ASAAS_ENV`/chave no ambiente de produção.
