# Revisão de segurança do Bloco 9 (3 pontos)

Resultado da verificação no projeto e no banco, e os ajustes mínimos necessários. A matriz de planos não muda, o 9.1 não entra e nenhum outro bloco avança.

## 1. Leitura direta pelo cliente (SELECT) — falha confirmada

Verificado no banco: as cinco tabelas têm INSERT/UPDATE/DELETE já protegidos por plano, mas a política de **SELECT** de `produtos`, `estoque_movimentacoes`, `funcionarios`, `os_anexos` e `despesas` exige apenas `can_access_org(organization_id)`, sem checar o recurso.

Verificado no código: há leitura direta pelo frontend em `src/lib/estoque.ts` (produtos e movimentações), `src/routes/mecanicos.tsx` e `src/routes/ordens.tsx` (funcionários), `src/routes/index.tsx` e `src/routes/relatorios.tsx` (despesas). Ou seja, hoje um usuário de plano Básico consegue consultar esses dados direto pela API, mesmo com a interface bloqueada.

Ajuste: uma migration que recria as políticas de SELECT somando o gate de plano ao gate de organização:

- `produtos`, `estoque_movimentacoes` → `estoque`
- `funcionarios` → `equipe`
- `os_anexos` → `anexos_os`
- `despesas` → `financeiro_avancado`

O dado permanece no banco (downgrade não apaga nada) e volta a aparecer no upgrade — apenas o acesso de leitura fica suspenso enquanto o plano não tiver o recurso. As leituras internas do sistema que precisam continuar funcionando não são afetadas, porque passam por funções `SECURITY DEFINER` (`reconciliar_estoque_os`) ou pelo portal público, que já valida `portal_cliente`.

## 2. Gates de servidor faltando em Equipe e Financeiro

Confirmado: `exigirRecurso` existe hoje só em Estoque, Anexos, Placa e Portal.

Ajuste:

- `src/lib/equipe.functions.ts` → `exigirRecurso("equipe")` em `listarMembrosOrg`, antes da checagem de permissão.
- Despesas: hoje são criadas e excluídas direto pelo cliente em `src/components/despesas-painel.tsx`. Passam a usar novas funções de servidor com `exigirRecurso("financeiro_avancado")`.
- Meta de faturamento: hoje é um update direto em `organizations` (`src/routes/configuracoes.tsx`), sem gate de plano. Passa a usar uma função de servidor com `exigirRecurso("financeiro_avancado")`.
- Cadastro/edição de funcionários continua pelo cliente, já protegido por RLS de escrita e agora também de leitura.

## 3. Relatórios no Básico

Confirmado: `/relatorios` inteira está dentro de `RecursoGate feature="financeiro_avancado"`, o que bloqueia também o financeiro básico.

Ajuste: remover o gate da página inteira e aplicar por seção.

- Livre no Básico: filtro de período e o card "Fechamento do período" reduzido a faturado, recebido e pendente.
- Bloqueado sem `financeiro_avancado` (com cartão de upsell no lugar): despesas, resultado estimado, ticket médio, devedores, meta do mês, comparação mês atual x anterior e os rankings de serviços.
- As consultas de despesas só disparam quando o recurso está liberado, para não gerar chamadas negadas.

## Detalhes técnicos

- Uma migration com `DROP POLICY` / `CREATE POLICY` de SELECT nas cinco tabelas, usando `can_access_org(organization_id) AND org_tem_recurso('<feature>', organization_id)`.
- Novas funções em `src/lib/despesas.functions.ts` (criar/excluir despesa) e `src/lib/financeiro.functions.ts` (salvar meta), ambas com `requireSupabaseAuth` + `exigirRecurso`.
- `src/routes/relatorios.tsx` reorganizada em blocos condicionais com `temRecurso("financeiro_avancado")` e `UpsellCard`.

## Fora de escopo

Matriz de planos, convites/limite de usuários (9.1) e qualquer outro bloco.
