# Auditoria geral — Etapas 3 a 10 (somente análise)

Nada foi alterado. Base analisada: 19 rotas, 9 componentes próprios, 22 tabelas, 5 server-fn modules.

## ETAPA 3 — Ordem de serviço

✅ Já existe: `lancamentos` (numeração por oficina, data, cliente_id, veiculo_id, valor, desconto, pago, observações, scanner), `lancamento_itens` (nome, valor, quantidade, servico_id), assistente de OS em 2 passos, catálogo livre por oficina, busca ampliada, histórico por cliente/item, leitura de placa por foto (IA já ativa via `placa.functions.ts`).

🟡 Parcial:
- Status: só existe `pago` (booleano). Menor adaptação: coluna `status` em `lancamentos` + badge (o componente `status-badge.tsx` já existe e é reutilizável).
- Peças x mão de obra: `lancamento_itens` já tem quantidade e valor. Falta apenas `tipo` (servico/peça) e `custo` — 2 colunas, sem tabela nova.
- Orçamento x OS: a rota `/orcamentos` é placeholder (`EmBreve`). Não vale página nova: orçamento = OS com `status = orcamento` + campo de aprovação, reusando `/ordens`.

🔴 Não existe: fotos/vídeos por OS (bucket `emergencia` já existe e o padrão de upload assinado em `emergencia.functions.ts` é 100% reaproveitável), checklist personalizável, garantia, cronômetro, PDF/impressão (nenhuma lib nem `window.print` no projeto).

💰 Complexidade: status baixo · peça/mão de obra baixo · aprovação de orçamento baixo · PDF médio · fotos médio · checklist médio · garantia médio · cronômetro médio.

♻️ Reaproveitar: `/ordens`, `lancamento_itens`, `status-badge`, `historico-cliente`, padrão de storage da emergência.

## ETAPA 4 — Financeiro

✅ Já existe: faturamento por período com filtros e presets (hoje, 7/30 dias, mês atual/passado), recebido, pendente, total de serviços, scanner, gráficos, cards reordenáveis.

🟡 Parcial: ticket médio, semanal, comparação com mês anterior e clientes devendo são deriváveis dos dados atuais — só falta o cálculo na tela, sem migration. Contas a receber = `pago = false` já existente.

🔴 Não existe: despesas, formas de pagamento, custo de peça/margem/lucro, metas, fechamento do dia. Mínimo real: 1 tabela `despesas` + coluna `forma_pagamento` em `lancamentos` + `custo` no item. Meta pode ficar em `organizations` (coluna) em vez de tabela nova.

💰 ticket médio/comparativo baixo · fechamento do dia baixo (após despesas) · despesas baixo · formas de pagamento baixo · margem médio · metas baixo.

♻️ Reaproveitar: dashboard `/index.tsx`, filtros de data já prontos, `/relatorios` (hoje vazio) como tela de fechamento.

## ETAPA 5 — Agenda

✅ Já existe: só a rota `/agenda` e o item no menu.

🟡 Parcial: nada funcional; página é `EmBreve`. Reaproveita-se o componente `Calendar`, seletor de cliente e de item já usados na OS.

🔴 Não existe: tabela de agendamentos, checagem de conflito de horário, confirmação/cancelamento, WhatsApp de agendamento (não há nenhum `wa.me` fora do módulo emergência/assinatura).

💰 agenda base médio · conflito de horário baixo · WhatsApp de lembrete baixo.

## ETAPA 6 — Estoque, peças e fornecedores

✅ Nada além da rota `/estoque` (placeholder).

🟡 Parcial: `servicos_catalogo` já é um catálogo por oficina com valor e ativo — pode virar a base de "produtos" com poucas colunas (`tipo`, `estoque`, `estoque_minimo`, `preco_compra`), evitando tabela nova. `lancamento_itens` já liga item↔OS, então baixa automática é gatilho sobre tabela existente.

🔴 Não existe: movimentações de estoque, fornecedores, cotações.

💰 estoque no catálogo baixo · baixa automática médio · movimentações médio · fornecedores/cotação alto.

## ETAPA 7 — Portal / link do cliente

✅ Já existe padrão pronto e seguro: `/emergencia/$token` usa `token_publico uuid` + server functions com `supabaseAdmin` e devolve só os campos liberados. Não expõe IDs sequenciais.

🟡 Parcial: basta replicar esse padrão para OS — coluna `token_publico` em `lancamentos` + 1 rota pública + 1 server fn de leitura filtrada. Não precisa de tabela nova nem de QR Code.

🔴 Não existe: a rota pública da OS e o controle de quais fotos são liberadas.

💰 baixo/médio.

## ETAPA 8 — WhatsApp, pós-venda e retenção

✅ Já existe: links `wa.me` funcionando em `/emergencias` e no bloqueio de assinatura; telefone em `clientes`.

🟡 Parcial: botões de WhatsApp com mensagem pronta (orçamento, pronto, cobrança) são apenas UI sobre dados existentes — custo baixo, sem API paga. Fidelidade (visitas, total gasto, última visita, melhores clientes) já é derivável de `lancamentos` + `clientes`, sem tabela nova.

🔴 Não existe: serviços recomendados/recusados, lembretes de retorno/km/garantia, avaliações. Mínimo: 1 tabela de "oportunidades/lembretes" cobrindo os três casos em vez de três tabelas.

💰 botões WhatsApp baixo · fidelidade baixo · recusados/lembretes médio · avaliações médio.

## ETAPA 9 — Dashboard e inteligência

✅ Já existe: faturamento do período, recebido, pendente, serviços, scanner, faturado hoje, gráficos, filtro de datas, layout reordenável salvo em localStorage.

🟡 Parcial: ranking de serviços mais realizados e de maior faturamento sai direto de `lancamento_itens` (sem migration). Comparação mensal, clientes novos, % de retorno e dia mais fraco também são calculáveis com os dados atuais.

🔴 Não existe: despesas/resultado, margem por serviço (depende de `custo`), "serviços em andamento" (depende do status da Etapa 3), textos automáticos de análise.

💰 rankings baixo · comparativos baixo · análise textual médio (pode usar a IA já integrada).

♻️ Reaproveitar: ampliar `/index.tsx` e usar `/relatorios` para o aprofundamento. Não criar outro dashboard.

## ETAPA 10 — IA, planos e acabamento

**IA** ✅ Gateway Lovable já integrado e funcionando (`placa.functions.ts`, modelo Gemini). Assistente técnico e explicação de código de falha reaproveitam a mesma chave e o mesmo padrão de server function — 🔴 falta só a tela/prompt. Complexidade baixa/média. Faz sentido restringir por segmento e por plano.

**Planos** ✅ `plan_tier` (basico/profissional/premium), `plan_features`, `subscriptions`, `getContextoAcesso` devolvendo `recursos`, e `useAcesso().temRecurso()` já pronto nas telas. 🟡 Hoje só há 6 features cadastradas (clientes, ordens, veiculos, relatorios, leitura_placa, emergencia) e as telas quase não chamam `temRecurso` — falta apenas cadastrar as novas features e aplicar o gate nas páginas. Sem migration.

**Painel /assinantes** ✅ oficinas, planos, status (teste/ativa/vencida/suspensa/cancelada), receita mensal, ativar/suspender/cancelar/renovar, detalhe, histórico administrativo (`subscription_history`), criar/editar/excluir. 🔴 Falta só: filtro/contador de inadimplentes e de cancelamentos, e "conceder dias extras" (a ação `renovar` já existe, faltaria parametrizar dias). Complexidade baixa.

**Página de vendas** 🔴 Não existe. A rota `/` é o dashboard atrás de login; só `/emergencia`, `/criar-conta` e recuperação são públicas. Precisa de 1 rota pública nova. Complexidade média.

**Identidade visual** — cores centralizadas em `src/styles.css` (tokens OKLCH + Tailwind v4), sem cores fixas relevantes nos componentes: trocar paleta é mudança pequena, num arquivo. Logo: `src/assets/kevincar.png` referenciada na sidebar e no favicon. "Kevin Car" aparece nos títulos/meta de praticamente todas as rotas, no `auth-gate` e na chave de localStorage — trocar o nome é ~20 arquivos, mecânico, risco baixo.

**Termos automotivos** — dinâmicos já: `segmento-item.ts` (rótulos por tipo/segmento) usado em `/veiculos` e `/ordens`. Ainda fixos: menu lateral ("Veículos", "Mecânicos"), dashboard ("Veículos em andamento", "Na oficina hoje", "scanner"), `/clientes`, `/servicos`, `/configuracoes`, textos de assinatura e todas as metas de SEO. "Scanner" está no banco (`usou_scanner`, `valor_scanner`) — melhor manter a coluna e só renomear o rótulo por segmento.

---

## TOP 10 que mais valem a pena

1. Status da OS (destrava andamento, dashboard e portal do cliente)
2. Peça x mão de obra + custo no item
3. Orçamento com aprovação/recusa dentro de `/ordens`
4. PDF/impressão de OS, orçamento e recibo
5. Botões de WhatsApp com mensagem pronta
6. Portal público da OS por token
7. Despesas + fechamento do dia
8. Fotos da OS (antes/durante/depois)
9. Rankings e comparativos no dashboard
10. Gate de recursos por plano nas telas

## Podem ficar para depois

Cronômetro, checklist personalizável, avaliações, fornecedores e cotação, estoque avançado com movimentações, IA de diagnóstico, metas, agenda completa, rebranding.

## Ordem recomendada

Status da OS → peça/mão de obra → orçamento/aprovação → PDF → WhatsApp → portal do cliente → despesas/fechamento → fotos → dashboard avançado → planos/gate → agenda → estoque → rebranding.

## Resumo técnico

- Migrations prováveis: 6 a 8 no total.
- Tabelas alteradas: `lancamentos` (status, forma_pagamento, token_publico, garantia), `lancamento_itens` (tipo, custo), `servicos_catalogo` (estoque), `organizations` (meta), `plan_features` (linhas novas).
- Tabelas novas realmente indispensáveis: `despesas`, `agendamentos`, `os_anexos`, `oportunidades_lembretes`. As demais podem ser evitadas.
- Páginas apenas adaptadas: `/ordens`, `/index`, `/relatorios`, `/orcamentos`, `/estoque`, `/agenda`, `/assinantes`, `/clientes`.
- Páginas realmente novas: portal público da OS e página de vendas.
