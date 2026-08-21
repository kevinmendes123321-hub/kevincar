# Correções do Checklist Final — bloco único

Causas confirmadas no banco/código antes de planejar. Nenhuma funcionalidade nova, nenhuma refatoração fora do escopo.

## 1. Bloqueio de horário quebrado

Causa confirmada: a tabela `agenda_bloqueios` tem os gatilhos `agenda_bloqueios_validar` (INSERT/UPDATE) apontando para a função `validar_vinculos_agendamento()`, que é escrita para a tabela de agendamentos e lê `NEW.cliente_id`, `NEW.veiculo_id` e `NEW.servico_id` — colunas que não existem em `agenda_bloqueios`. Resultado: erro `42703 record "new" has no field "cliente_id"` em qualquer bloqueio.

Correção mínima: criar uma função de validação própria do bloqueio que confere apenas `responsavel_id` (mesmo padrão, mesma mensagem) e trocar os dois gatilhos de `agenda_bloqueios` para ela. A validação dos agendamentos fica exatamente como está.

## 2. Expediente validado no banco

Causa confirmada: `agendar_horario()` valida antecedência, conflito e bloqueio, mas não consulta a tabela `expediente`. A regra só existe na tela.

Correção: dentro de `agendar_horario()`, quando a organização tiver expediente ativo, exigir que o intervalo (convertido para o fuso America/Bahia) caia inteiramente dentro de um único período ativo do dia da semana correspondente. Fora disso, erro claro ("Horário fora do expediente..."). Sem expediente cadastrado, comportamento atual é mantido.

## 3. Gates de plano também na escrita

Estado confirmado: `agendamentos` já exige o recurso em INSERT/UPDATE/DELETE; `produtos`, `estoque_movimentacoes`, `despesas`, `funcionarios` e `os_anexos` exigem o recurso só na leitura.

Correção: recriar as policies de escrita dessas tabelas com `can_access_org(...) AND org_ativa(...) AND org_tem_recurso('<recurso>', organization_id)`:

| Tabela | Recurso |
|---|---|
| produtos, estoque_movimentacoes | estoque |
| despesas | financeiro_avancado |
| funcionarios | equipe |
| os_anexos | anexos_os |

`org_tem_recurso` já libera super admin e trata teste como Premium. Nenhum dado é apagado no downgrade: só leitura/escrita ficam bloqueadas e voltam no upgrade.

## 4. Funcionário sem `financeiro.ver`

Estado confirmado: OS e itens de OS já estão protegidos por `financeiro.ver` com as views `os_operacional`/`os_itens_operacional`. Faltam dois pontos:

- `despesas`: leitura hoje exige só o recurso do plano; passa a exigir também `financeiro.ver` (leitura e escrita).
- `produtos`: a tabela expõe `preco_custo`/`preco_venda` a qualquer papel. Seguindo o padrão já usado nas OS, crio a view `produtos_operacional` (sem custo) e restrinjo a leitura da tabela `produtos` a quem tem `financeiro.ver`. A tela de Estoque passa a ler da view quando o usuário não tem a permissão, escondendo as colunas de custo e o card "Valor em estoque (custo)". Consultar produto, ver saldo, usar produto na OS e movimentar estoque continuam funcionando.

## 5. Teste Premium aparecendo como Básico

Causa confirmada: `/assinantes` mostra `assinatura.plano` cru; em teste o plano gravado é `basico` enquanto o plano efetivo é Premium.

Correção só de apresentação: quando o status for `teste` e o teste estiver válido, exibir "Teste Premium" na tabela, nos cards e no detalhe. Regra e duração de 3 dias intocadas.

## Detalhes técnicos

- Migrations: (a) função + gatilhos de `agenda_bloqueios`; (b) `agendar_horario` com checagem de expediente; (c) policies de escrita com gate de recurso; (d) `despesas` com `financeiro.ver` e view `produtos_operacional` + policy de `produtos` (com GRANT).
- Arquivos previstos: `src/routes/estoque.tsx`, `src/components/produto-form.tsx` (leitura via view quando sem permissão), `src/lib/estoque.ts`, `src/routes/assinantes.tsx` (rótulo do teste). Ajustes pontuais onde a listagem de produtos é usada na OS.
- Testes: os 16 itens da lista, executados por API autenticada (owner, mecânico, plano Básico, super admin) e pela interface, com relatório final e confirmação de isolamento multiempresa.
