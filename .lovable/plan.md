# Bloco 5 — Financeiro e Gestão

Verificação feita agora: não existe nenhuma tabela `despesas`, nenhuma coluna de forma de pagamento em `lancamentos` e nenhuma coluna de meta em `organizations`. `/relatorios` está vazia (componente "Em breve"), o dashboard `/index.tsx` já calcula faturamento, recebido, pendente, scanner e total de serviços com filtro de datas. `lancamento_itens` já tem `tipo` e `custo_unitario` (Bloco 3).

## JÁ EXISTE E SERÁ REAPROVEITADO

- Filtros de data e cálculo de faturamento/recebido/pendente do dashboard.
- `lancamentos` (valor, valor_scanner, desconto, pago, data, cliente_id) e `lancamento_itens` (`tipo`, `custo_unitario`, quantidade, valor).
- Padrão de WhatsApp (`os-mensagens.ts`) para a lista de clientes devendo.
- RLS por `can_access_org(organization_id)` e trigger `set_org_id()`.
- Rota `/relatorios` (vazia) — vira a tela de financeiro, sem criar página nova.

## ALTERAÇÕES NECESSÁRIAS

1. **Despesas**: cadastro simples (lista + formulário) dentro de `/relatorios`, rotulado como **despesas operacionais adicionais**. A categoria "Peças" continua existindo, mas sem qualquer vínculo automático com o `custo_unitario` da OS — aviso na interface para não relançar ali um custo já informado no item da OS (evita dupla contagem).
2. **Forma de pagamento**: uma única forma por OS (sem pagamento parcial ou múltiplas formas nesta etapa) — seletor na OS (dinheiro, pix, débito, crédito, transferência, outro), vazio = "Não informado" para as OS antigas.
3. **Fechamento do dia/período** em `/relatorios`: faturamento, recebido, pendente, mão de obra, peças vendidas, custo das peças, despesas, resultado estimado, nº de OS, ticket médio.
4. **Comparação mês atual x mês anterior**: faturamento, recebido, ticket médio, nº de OS — variação só quando o mês anterior tiver base > 0.
5. **Clientes devendo**: apenas OS efetivamente aprovadas/realizadas e ainda não pagas — nunca orçamento, aguardando aprovação, recusado ou cancelado. Mostra cliente, OS, data, total, telefone e botão de WhatsApp.
6. **Meta mensal**: campo em Configurações; se vazia, nada é exibido.
7. **Dashboard**: acrescentar poucos cards (despesas, resultado estimado, ticket médio, meta mensal, comparação com mês anterior), mantendo o layout reordenável atual.
8. **Rankings**: serviços mais realizados e de maior faturamento, derivados de `lancamento_itens`.

## BANCO — 1 migration

- **Tabela `despesas`**: SIM, necessária (não existe equivalente). Campos: `id`, `organization_id` (default `set_org_id`), `descricao`, `categoria` (texto livre, nullable), `valor`, `data`, `observacao`, `created_at`. GRANTs para `authenticated`/`service_role`, RLS com `can_access_org(organization_id)`, trigger `set_org_id`, check `valor >= 0`.
- **Coluna `lancamentos.forma_pagamento`**: SIM, uma coluna resolve — `text NULL`, com CHECK aceitando `dinheiro`, `pix`, `debito`, `credito`, `transferencia`, `outro` ou NULL. OS antigas ficam NULL ("Não informado").
- **Coluna `organizations.meta_faturamento_mensal`**: SIM, resolve sem tabela de metas — `numeric NULL`.
- Nenhuma outra alteração de RLS ou multi-tenant.

## ARQUIVOS

Criados:
- `src/lib/financeiro.ts` — cálculos puros (agregações, ticket médio, variação, resultado estimado).
- `src/lib/despesas.ts` — categorias sugeridas e formas de pagamento.
- `src/components/despesas-painel.tsx` — lista + formulário de despesas.
- `src/components/clientes-devendo.tsx` — lista de pendências com WhatsApp.

Alterados:
- `src/routes/relatorios.tsx` — passa a ser a tela de financeiro (fechamento, despesas, comparação, devedores, rankings).
- `src/routes/index.tsx` — novos cards no conjunto de KPIs existente.
- `src/routes/ordens.tsx` — apenas o seletor de forma de pagamento e sua gravação.
- `src/routes/configuracoes.tsx` — campo de meta mensal.

## CÁLCULOS

**Filtro base de receita** — só entram OS com status `aprovado`, `em_servico`, `aguardando_peca`, `finalizado`, `entregue` e `concluido` (histórico, preservado como faturamento válido). Ficam de fora de todo cálculo financeiro os status `orcamento`, `aguardando_aprovacao`, `recusado` e `cancelado`; eles aparecem apenas num indicador separado "Em orçamento" (valor e quantidade), nunca como faturamento realizado.

- **Faturamento**: soma de `valor + valor_scanner` das OS do período que passam no filtro base.
- **Recebido**: mesma soma restrita a `pago = true`.
- **Pendente**: mesma soma com `pago = false`.
- **Peças vendidas**: `lancamento_itens` com `tipo = 'peca'` das OS do filtro base → soma `valor × quantidade`.
- **Mão de obra**: itens com `tipo = 'servico'` das mesmas OS → soma `valor × quantidade`.
- **Custo das peças**: itens com `tipo = 'peca'` das mesmas OS → soma `custo_unitario × quantidade`.
- **Despesas**: soma de `despesas.valor` no período — despesas operacionais adicionais, sem nenhum vínculo automático com o custo das peças da OS (o custo da peça é descontado uma única vez, pelo item da OS).
- **Resultado estimado**: faturamento − custo das peças − despesas.
- **Ticket médio**: faturamento ÷ nº de OS do filtro base (0 quando não houver OS).
- **Rankings**: também restritos ao filtro base.
- **Meta**: faturamento do mês ÷ meta; falta, dias restantes e média/dia derivados da data atual.

## TESTES

Orçamento de R$ 1.000 não aumenta o faturamento; orçamento recusado não aparece como cliente devendo; OS cancelada não entra no faturamento; OS histórica `concluido` continua entrando normalmente nos relatórios; OS realizada e não paga entra como pendente; OS paga entra como recebido; cadastro de despesa; isolamento por oficina; forma de pagamento salva e recarrega; fechamento do dia conferido contra as OS do dia; custo de peça entrando no resultado uma única vez; resultado estimado correto; comparação mensal com e sem base no mês anterior; meta configurada e não configurada; dashboard abrindo sem erro; layout no celular; OS antigas (sem forma de pagamento e sem custo) continuam funcionando.

## CUSTO DE ALTERAÇÃO

Médio.
