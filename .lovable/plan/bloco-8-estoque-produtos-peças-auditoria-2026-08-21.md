# Bloco 8 — Estoque / Produtos / Peças (auditoria)

Nada foi alterado. Análise feita sobre `/estoque`, `/ordens`, `lancamento_itens`, `servicos_catalogo` e as migrations existentes.

## 1. O que já existe e será reaproveitado

- **Padrão multi-tenant completo**: trigger `set_org_id()` no INSERT, política única `acesso por oficina` com `can_access_org(organization_id)`, GRANTs para `authenticated`/`service_role` e trigger `set_updated_at()`. É exatamente o molde de `servicos_catalogo` e serve para produtos e movimentações.
- **`lancamento_itens`** já tem `tipo` (servico|peca), `quantidade`, `valor` e `custo_unitario` — a base histórica de custo do Bloco 5 já está pronta e não precisa mudar de conceito.
- **Status operacionais** (`src/lib/os-status.ts`) com os 10 estados, incluindo `concluido` histórico — servem de base para a regra de baixa.
- **`STATUS_RECEITA`** (`src/lib/financeiro.ts`) já separa OS que contam de OS que não contam.
- **Padrão de catálogo** (`src/lib/servicos-catalogo.ts` + `/servicos`): hook `useQuery`, cadastro por oficina, ativo/inativo, categorias sugeridas por segmento. O módulo de produtos segue o mesmo formato.
- **`src/lib/segmento-item.ts`** para rótulos genéricos ("Produto / Peça").

## 2. O que existe parcialmente

- `/estoque` é apenas `<EmBreve />` (placeholder com head/SEO pronto).
- Peças na OS já existem, mas **sem vínculo com produto** e **sem quantidade editável**: hoje o insert de `lancamento_itens` não envia `quantidade`, então toda peça grava 1. Para o estoque funcionar, o campo quantidade precisa entrar na UI da OS.
- `lancamento_itens.servico_id` aponta só para o catálogo de serviços; não há `produto_id`.

## 3. O que precisa ser criado

- Tabela de produtos.
- Tabela de movimentações (recomendada — ver item 5).
- Coluna de vínculo do item da OS com o produto.
- Tela `/estoque` (lista, filtros, cadastro, entrada e ajuste).
- Seletor de produto + quantidade dentro do formulário da OS.
- Lógica de baixa/estorno por reconciliação (item 6).

## 4. Tabelas e colunas necessárias

**`public.produtos`**
`id`, `organization_id`, `nome`, `sku` (opcional), `categoria` (opcional), `quantidade` numeric default 0, `estoque_minimo` numeric default 0, `preco_custo` numeric default 0, `preco_venda` numeric default 0, `observacao`, `ativo` bool default true, `created_at`, `updated_at`.
**Nome não é único.** Produtos diferentes podem repetir nome (marcas, aplicações, variações). O único índice único é `(organization_id, lower(sku))` **parcial**, aplicado só quando o SKU está preenchido. Nome repetido gera apenas um aviso visual no cadastro, nunca bloqueio.

**`public.estoque_movimentacoes`**
`id`, `organization_id`, `produto_id` (FK, **ON DELETE RESTRICT** — histórico nunca é apagado junto com o produto), `lancamento_id` (FK nullable, ON DELETE SET NULL), `lancamento_item_id` (FK nullable, **ON DELETE SET NULL** — apenas informativo), `tipo` (`entrada`|`saida_os`|`ajuste`|`estorno`), `quantidade` numeric (sempre positiva), `sinal` derivado do tipo, `motivo` text, `saldo_apos` numeric, `created_at`, `created_by`.

**Chave lógica do histórico: `lancamento_id` + `produto_id`.** A reconciliação e todas as consultas de histórico agrupam por esse par; `lancamento_item_id` é opcional e serve só para referência visual. Como salvar a OS apaga e recria `lancamento_itens`, o item pode desaparecer sem afetar nada: o saldo movimentado por aquela OS para aquele produto continua íntegro.

**`public.lancamento_itens`**: nova coluna `produto_id uuid NULL REFERENCES public.produtos(id) ON DELETE RESTRICT`. Nula em todas as linhas antigas — peça manual continua válida.

**Exclusão de produto:** produto com qualquer movimentação ou vinculado a item de OS **não é excluído** — a tela oferece apenas **inativar**. Exclusão definitiva só é aceita para produto sem nenhum histórico. Todo o `estoque_movimentacoes` é preservado.

Constraints simples: `quantidade >= 0` em produtos (garante no próprio banco que o saldo nunca fica negativo), `preco_custo >= 0`, `preco_venda >= 0`, `estoque_minimo >= 0`, `tipo` restrito aos 4 valores.

## 5. Recomendação sobre `estoque_movimentacoes`

**Sim, recomendo criar.** Motivos:

- Sem histórico, a única informação é o saldo atual; qualquer divergência vira "sumiu peça" sem explicação.
- A OS é salva com **delete + insert de todos os itens** (o código atual apaga `lancamento_itens` da OS e reinsere). Sem um registro do que já foi consumido por aquela OS, é impossível saber se a baixa já ocorreu — o risco de baixa dupla é real.
- Com movimentações, o saldo é auditável e o estorno é apenas mais uma linha, nunca uma edição destrutiva.
- Custo baixo: uma tabela append-only e o mesmo padrão de RLS.

O saldo continua materializado em `produtos.quantidade` (leitura rápida da tela), mas sempre atualizado junto com a movimentação, dentro da mesma função de servidor.

## 6. Regra exata de baixa, edição, cancelamento e estorno

**Status que consomem estoque** (OS realmente em execução): `aprovado`, `em_servico`, `aguardando_peca`, `finalizado`, `entregue`, `concluido`.
**Status que não consomem**: `orcamento`, `aguardando_aprovacao`, `recusado`, `cancelado`.

**Mecanismo: reconciliação por OS, não delta por evento.**
Em toda gravação de OS e em toda mudança de status, uma única função de servidor executa:

```text
alvo   = se status consome estoque -> soma das quantidades por produto nos itens atuais da OS
         senão -> 0 para todos os produtos
atual  = soma das movimentações já registradas para essa OS por produto
       (saida_os negativa, estorno positiva)
diff   = alvo - atual
se diff > 0 -> registra saida_os de diff
se diff < 0 -> registra estorno de |diff|
se diff = 0 -> nada acontece
```

Consequências diretas:

- **Baixa dupla é impossível**: a decisão sempre compara com o que já foi movimentado, então salvar a OS dez vezes não muda nada.
- **Quantidade alterada**: gera só a diferença.
- **Peça removida da OS**: alvo cai a zero para aquele produto e o estorno é automático.
- **OS cancelada/recusada**: alvo vira zero em tudo e o estoque volta integralmente.
- **OS reaberta**: baixa novamente, pois o alvo volta a ser positivo.
- **OS excluída**: estorno total antes do delete.
- **Estoque negativo é proibido nesta versão.** Antes de efetivar qualquer saída, o saldo é validado. Faltando quantidade, a operação inteira é abortada (nenhuma movimentação parcial) e o erro nomeia o produto, o disponível e o necessário — ex.: "Pastilha de freio: disponível 2, necessário 5". Não haverá configuração para liberar negativo.

**Transação e concorrência.** A reconciliação roda inteira dentro de uma função de banco `SECURITY DEFINER` (`public.reconciliar_estoque_os`), chamada por RPC a partir de uma função de servidor autenticada. Dentro dela, na mesma transação e nesta ordem: `SELECT ... FOR UPDATE` nas linhas de `produtos` envolvidas (ordenadas por `id`, para evitar deadlock), cálculo de alvo/atual/diff, validação de saldo, `INSERT` nas movimentações e `UPDATE` do saldo. Duas operações simultâneas sobre o mesmo produto são serializadas pelo lock: a segunda só lê o saldo depois da primeira concluir, então ou passa com o saldo já atualizado ou é rejeitada por falta de estoque. Nada de consistência dependendo do frontend — o cliente só chama e trata o erro.


## 7. Arquivos criados/alterados

Criados:
- `src/lib/estoque.ts` — tipos, categorias sugeridas por segmento, rótulos genéricos, regra de estoque baixo.
- `src/lib/estoque.functions.ts` — entrada, ajuste, inativação/exclusão e a chamada da reconciliação transacional (RPC `reconciliar_estoque_os`).
- `src/components/produto-form.tsx` — cadastro/edição de produto.
- `src/components/estoque-movimento-dialog.tsx` — entrada e ajuste com motivo.
- `src/routes/estoque.tsx` — substitui o placeholder.

Alterados:
- `src/routes/ordens.tsx` — seletor de produto no item tipo peça, campo quantidade, preenchimento de preço/custo, chamada da reconciliação ao salvar, ao trocar status e ao excluir.
- `src/components/app-sidebar.tsx` — apenas rótulo, se necessário.

Nada em `os-documento.tsx`, financeiro ou portal do cliente.

## 8. Integração com `lancamento_itens`

- Ao escolher um produto, o item da OS grava `produto_id`, `nome` (cópia do nome do produto), `valor` = preço de venda no momento, `custo_unitario` = preço de custo no momento e `quantidade`.
- Depois disso o item é **independente**: mudar o preço do produto no futuro não altera nenhuma OS antiga. `lancamento_itens` continua sendo a fonte histórica de custo do Bloco 5 — nenhum cálculo financeiro passa a ler `produtos`.
- Peça digitada à mão continua funcionando com `produto_id` nulo e nunca movimenta estoque.
- Serviços seguem intactos.

## 9. Isolamento entre oficinas

- `produtos` e `estoque_movimentacoes` com RLS `can_access_org(organization_id)` + trigger `set_org_id()`, idêntico às tabelas atuais.
- Trigger de validação no estilo do `validar_vinculos_lancamento()`: rejeita `lancamento_itens.produto_id` cujo produto pertença a outra oficina, e rejeita movimentação em que produto e lançamento sejam de organizações diferentes.
- Os seletores só listam produtos ativos da própria oficina, e a função de servidor confere a organização antes de movimentar.

## 10. Riscos para dados existentes

Baixo. Todas as colunas novas são opcionais e com default; nenhuma OS antiga tem `produto_id`, então **nenhuma** entra na reconciliação (alvo e atual são zero). Valor, custo, número, status e pagamento das 153 OS históricas ficam intocados. O único ajuste visível em OS existentes é o campo quantidade passar a ser editável — o valor gravado hoje continua 1.

Ponto de atenção honesto: se o usuário editar uma OS antiga e vincular uma peça a um produto, aí sim ocorre baixa — comportamento correto e explícito.

## 11. Testes

1. Cadastrar produto, editar, inativar; verificar isolamento por oficina.
2. Entrada manual e ajuste com motivo; conferir saldo e histórico.
3. OS em `orcamento` com peça de estoque → saldo inalterado.
4. Mudar para `aprovado` → baixa exata da quantidade.
5. Salvar a mesma OS várias vezes → sem baixa dupla.
6. Aumentar/diminuir quantidade → apenas a diferença é movimentada.
7. Remover a peça da OS → estorno.
8. Cancelar a OS → estorno total; reabrir → baixa de novo.
9. Excluir a OS → estorno total.
10. Peça manual sem produto → nenhuma movimentação.
11. Estoque abaixo do mínimo e zerado aparecem no filtro "Estoque baixo".
12. Alterar preço do produto e reabrir OS antiga → custo histórico inalterado.
13. OS históricas continuam com valor, número e status originais.
14. Saída maior que o saldo → bloqueada, com mensagem citando produto, disponível e necessário; nenhuma movimentação parcial gravada.
15. **Concorrência:** duas reconciliações simultâneas disputando o mesmo saldo (ex.: saldo 5, duas OS pedindo 4 ao mesmo tempo) → uma conclui, a outra é rejeitada por saldo insuficiente; saldo final coerente, sem movimentação órfã.
16. Excluir produto com movimentações → bloqueado, com opção de inativar; histórico intacto.

## 12. Complexidade estimada

**Média.** Duas tabelas novas, uma coluna em `lancamento_itens`, uma tela nova e alterações pontuais na OS. O trecho mais delicado é a reconciliação, que é justamente onde a abordagem escolhida elimina os casos de inconsistência.

---

Esta é somente a auditoria do Bloco 8. Não vou implementar nada até sua autorização.
