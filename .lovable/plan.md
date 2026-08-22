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

3. **Verificação pós-ativamento**
   - Acessar `/plano` e confirmar que o checkout recorrente aponta para `https://api.asaas.com/v3`.
   - Realizar um pagamento de teste de valor mínimo (R$ 1,00 ou o menor permitido) e confirmar recebimento do webhook em `/api/public/asaas-webhook`.
   - Confirmar no painel `/assinantes` que o status de pagamento e os IDs do Asaas aparecem corretamente.

## Riscos e cuidados

- A URL do webhook publicada (`https://kevincar.lovable.app/api/public/asaas-webhook`) deve estar cadastrada no dashboard do Asaas em produção.
- O token de webhook é validado por comparação de tempo constante; nenhum log expõe a chave.
- Planos e preços continuam vindo de `src/lib/precos.server.ts`; os valores de produção são os mesmos (R$ 39,90 / 69,90 / 99,90).

## Escopo fora desta tarefa

- Não haverá mudança de schema, RLS, migração ou tela.
- Não haverá alteração no fluxo de teste grátis, carência ou downgrade.
