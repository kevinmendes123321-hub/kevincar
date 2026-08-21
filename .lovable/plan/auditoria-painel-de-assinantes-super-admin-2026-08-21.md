# Auditoria — Painel de Assinantes (Super Admin)

Somente auditoria. Nada foi implementado.

## 1. O que já existe e pode ser reaproveitado

- Rota `/assinantes` protegida por `is_super_admin()` no servidor (`exigirAdminGeral`) em todas as funções.
- Funções de servidor já prontas: `listarAssinantes`, `detalharAssinante`, `criarAssinante`, `editarAssinante`, `acaoAssinatura` (ativar/suspender/cancelar/renovar) e `excluirAssinante`.
- Busca, filtro por plano e filtro por status já existem na tela.
- O diálogo "Gerenciar" já edita: nome, responsável, telefone, e-mail, CNPJ, plano, status, valor mensal, vencimento, próxima cobrança, fim do teste e observações — exatamente os campos que o lápis precisa. O lápis pode abrir o MESMO diálogo, sem duplicar lógica.
- Histórico administrativo (`subscription_history`) já registra criar/editar/ativar/suspender/cancelar/renovar com admin e data.

## 2. Receita deste mês — hoje NÃO é calculável de verdade

Estado real do banco:

- `subscriptions` guarda apenas o valor vigente (`valor_mensal`), `data_vencimento` e `proxima_cobranca`. Não guarda pagamentos.
- `subscription_history` guarda a AÇÃO (inclusive "renovar"), mas **não guarda valor pago, data de pagamento nem competência**.
- Não existe nenhuma tabela de pagamentos/faturas.
- Hoje há 8 organizações: 6 em teste, 1 ativa, 1 cancelada — e **todas com `valor_mensal = 0`**.

Conclusão: somar assinaturas ativas seria inventar receita. Para "dinheiro efetivamente recebido" falta estrutura.

**Estrutura mínima proposta (1 migration):** tabela `public.assinatura_pagamentos`
(`organization_id`, `valor`, `data_pagamento`, `competencia`, `plano`, `forma`, `observacao`, `registrado_por`, `created_at`), com RLS liberando somente `is_super_admin()`, GRANTs para `authenticated`/`service_role`, e registro automático de pagamento quando o super admin usar "Renovar" ou "Ativar" (com valor confirmado na hora).

Receita deste mês = soma de `assinatura_pagamentos.valor` com `data_pagamento` dentro do mês atual. Enquanto não houver pagamentos, o card mostra R$ 0,00 com a observação "nenhum pagamento registrado neste mês" — nunca um valor estimado.

## 3. Previsão do próximo mês

Cálculo proposto (sem inventar dado):

- Considera apenas assinaturas com status **ativa**.
- Soma `valor_mensal` de cada uma cuja `proxima_cobranca` cai dentro do próximo mês; quando `proxima_cobranca` for nula, assume cobrança mensal recorrente e entra na soma.
- **Fora da previsão:** teste, cancelada e suspensa.
- **Vencidas:** recomendação é exibi-las fora da previsão principal, num rótulo secundário "em atraso: R$ X (Y assinantes)". Motivo: é dinheiro a cobrar, não previsão do próximo ciclo — misturar inflaria o número.

Rótulo do card: "Previsão próximo mês (faturamento)". Nunca "lucro".

## 4. Contagem por plano

Direto de `subscriptions`, sem depender de filtro de tela:

- Principal: `count(*)` por `plano` com `status = 'ativa'`.
- Secundária: `count(*)` por `plano` com `status = 'teste'` e teste ainda válido (`teste_fim >= hoje`).
- Testes vencidos não entram em nenhuma das duas contagens (aparecem em "vencidos/expirados").

Cálculo feito no servidor, dentro de uma nova função `resumoAssinaturas` protegida por `is_super_admin()`, para que nenhum usuário comum consiga obter números globais.

## 5. Impacto real de excluir uma organização (risco alto)

Verificado nas chaves estrangeiras reais do banco:

- **CASCADE (apaga junto, sem volta):** clientes, veículos/itens, serviços do veículo, lançamentos (OS), itens da OS, funcionários, produtos, movimentações de estoque, catálogo de serviços, convites de acesso, membros da organização, assinatura, histórico da assinatura, chamados de emergência, configuração de emergência, push.
- **SEM regra (bloqueia a exclusão):** `despesas` e `os_anexos` — a exclusão falha com erro de chave estrangeira se existir qualquer registro.
- **RESTRICT:** `estoque_movimentacoes → produtos` também bloqueia a exclusão quando há movimentação.
- Arquivos no storage (fotos da OS, comprovantes) **não** são apagados: viram lixo órfão.
- Usuários em `auth.users` continuam existindo, porém sem organização — ficariam num limbo de login.

Ou seja, a `excluirAssinante` atual ou apaga toda a operação da empresa ou falha no meio, dependendo dos dados.

## 6. Recomendação: arquivar, não excluir

Recomendo **arquivamento/cancelamento** como ação da lixeira:

1. `status = 'cancelada'` na assinatura (bloqueia o acesso pelo gate já existente);
2. `ativo = false` nos membros, exceto registro do dono preservado;
3. marca `arquivada_em` na organização (coluna nova) e some da listagem padrão, com filtro "Arquivados" para reexibir;
4. registro em `subscription_history` com ação "arquivar".

Nada é apagado. A exclusão definitiva fica fora deste bloco. O texto do `ConfirmDialog` será:
"Tem certeza que deseja remover este assinante? Esta ação pode afetar o acesso da empresa ao Gestor Pro."

## 7. Organização visual proposta

- **Resumo do negócio** (linha 1): Total, Ativos, Em teste, Vencidos, Suspensos — cards compactos, `grid` 2 colunas no celular, 3 no tablet, 5 no desktop.
- **Financeiro** (linha 2): Receita deste mês e Previsão próximo mês — 2 cards maiores, com legenda explicando a diferença.
- **Assinantes por plano** (linha 3): Básico / Profissional / Premium, cada um com "X ativos" em destaque e "Y em teste" em texto secundário.
- Tabela com rolagem horizontal própria (`ResponsiveTable`) para não estourar a página no celular.
- Somente tokens da paleta oficial (primário, success, warning, destructive, muted).

## 8. Ações da tabela

- Lápis (Editar) → abre o diálogo de gerenciamento existente já na aba de edição.
- Lixeira (Remover/Arquivar) → `ConfirmDialog`.
- Ambos com `aria-label`, tooltip e área de toque de 44px (`IconButton` do `ui-padrao`).
- "Gerenciar" continua disponível para renovar/suspender/ativar e ver histórico.

## 9. Atualização automática

Hoje só existe `invalidateQueries(["assinantes"])`. Passa a invalidar também `["assinantes-resumo"]` em toda mutação (criar, editar, ativar, suspender, cancelar, renovar, arquivar, registrar pagamento), garantindo indicadores sempre coerentes com a tabela.

## 10. Arquivos que seriam alterados

- `src/routes/assinantes.tsx` — indicadores, agrupamento visual, ações da tabela, filtro de arquivados.
- `src/lib/assinaturas.functions.ts` — `resumoAssinaturas`, `arquivarAssinante`, `registrarPagamento`; ajustes na listagem.
- `src/lib/assinaturas.server.ts` — validadores das novas entradas.
- Novo componente de cartão de indicador (ou reuso do padrão do dashboard).
- Migration: tabela `assinatura_pagamentos` + coluna `arquivada_em` em `organizations` (com GRANTs e RLS restritos ao super admin).

## 11. Testes previstos

- Contagens por status/plano conferidas contra consulta SQL direta.
- Receita do mês = 0 sem pagamentos; passa a refletir exatamente os pagamentos registrados.
- Previsão ignora teste, cancelada e suspensa; vencidas aparecem só como "em atraso".
- Arquivar bloqueia acesso da empresa e preserva todos os registros.
- Indicadores atualizam após cada ação, sem número velho.
- Usuário não super admin recebe erro do servidor ao chamar as funções.
- Layout verificado em 360px, 390px, tablet e desktop, sem overflow horizontal.

## 12. Riscos para dados existentes

- Baixo: nada é apagado; a migration só adiciona tabela e coluna nova.
- O risco real hoje é a função `excluirAssinante` existente, que apaga em cascata toda a operação de uma empresa. Proponho substituí-la pelo arquivamento e manter a exclusão definitiva desativada.
- Nenhuma alteração em planos, gates, RLS de outras tabelas ou Auth.
