# Teste real: plano Básico a R$ 1,00 (temporário)

## Onde o preço está definido

Dois lugares, e os dois precisam mudar juntos:

1. `src/lib/precos.server.ts` (linha 9) — `PRECO_MENSAL.basico = 39.9`. É a fonte de verdade do valor cobrado: o servidor resolve o valor aqui ao criar o checkout de cartão e a assinatura Pix. O frontend nunca envia valor.
2. `src/lib/vendas.ts` (linha 201) — `preco: 39.9` do card do plano Básico. É apenas exibição (página de vendas e tela "Meu plano").

Se só o primeiro mudar, o cliente vê R$ 39,90 e é cobrado R$ 1,00.

## Alteração

- `src/lib/precos.server.ts`: `basico: 39.9` → `basico: 1.0`, com comentário `// TEMPORÁRIO — teste de cobrança real; voltar para 39.9`.
- `src/lib/vendas.ts`: `preco: 39.9` → `preco: 1.0`, com o mesmo comentário.

Nada mais: sem mudança de nome, recursos, outros planos, banco, webhook, autenticação, dashboard ou configuração do Asaas.

## Reversão

Ao final do teste, basta pedir "voltar o Básico para 39,90" e os dois valores voltam para `39.9` e os comentários são removidos.

## Observação sobre o teste

A cobrança será real na conta de produção do Asaas (R$ 1,00 mensal recorrente). Depois de confirmar o fluxo, cancele a assinatura de teste no Asaas para não gerar nova cobrança no mês seguinte — a reversão do preço no código não cancela uma assinatura já criada.
