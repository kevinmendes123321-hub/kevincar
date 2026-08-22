# Ativar Asaas em produção no Gestor Pro

## Objetivo
Trocar a integração do Asaas de Sandbox para Produção, mantendo todo o código existente (webhook, checkout recorrente, carência de 3 dias) inalterado.

## O que muda

1. **Secrets de produção**
   - `ASAAS_API_KEY` → chave de produção do Asaas.
   - `ASAAS_WEBHOOK_TOKEN` → token de produção configurado no dashboard do Asaas.
   - `ASAAS_ENV` → `production` (o código já usa `asaasAmbiente()` para escolher `api.asaas.com/v3`).

2. **Sem alteração de código**
   - `src/lib/asaas.server.ts`, `src/lib/assinatura-asaas.server.ts`, `src/routes/api/public/asaas-webhook.ts` e `src/routes/plano.tsx` já leem o ambiente dinamicamente.
   - Nenhuma URL, endpoint ou lógica de negócio precisa ser reescrita.

3. **Verificação pós-ativação**
   - Conferir internamente que o cliente HTTP do Asaas está usando `https://api.asaas.com/v3`.
   - Acessar `/plano` em uma conta de teste/controle e clicar em Assinar no plano Básico.
   - Confirmar que o checkout hospedado do Asaas abre normalmente em produção.
   - Fazer uma assinatura real do plano Básico por **R$ 39,90** — sem alterar o preço para R$ 1,00 e sem criar exceção de valor para teste, já que backend e webhook validam o valor oficial do plano.
   - Após o pagamento, verificar: recebimento do webhook; `status = ativa`; plano Básico aplicado; `status_pagamento = confirmado`; registro em `assinatura_pagamentos`; registro em `subscription_history`; IDs do Asaas visíveis no painel `/assinantes`.
   - Confirmar que nenhuma migration, RLS ou lógica existente foi alterada.
   - Reportar o resultado e aguardar aprovação antes de qualquer passo seguinte.


## Riscos e cuidados

- A URL do webhook publicada (`https://kevincar.lovable.app/api/public/asaas-webhook`) deve estar cadastrada no dashboard do Asaas em produção.
- O token de webhook é validado por comparação de tempo constante; nenhum log expõe a chave.
- Planos e preços continuam vindo de `src/lib/precos.server.ts`; os valores de produção são os mesmos (R$ 39,90 / 69,90 / 99,90).

## Escopo fora desta tarefa

- Não haverá mudança de schema, RLS, migração ou tela.
- Não haverá alteração no fluxo de teste grátis, carência ou downgrade.
