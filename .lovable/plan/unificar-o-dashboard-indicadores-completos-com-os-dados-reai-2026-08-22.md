# Unificar o Dashboard — indicadores completos com os dados reais

## Auditoria (somente leitura; nada no banco foi alterado)

**Não existem duas implementações do Dashboard.** Só existe `src/routes/index.tsx`, e ele já contém todos os cards da "versão completa" (Faturado hoje, Faturamento, Recebido, Pendente, Total de serviços, Scanner, Veículos em andamento, Despesas, Resultado, Ticket médio, Meta, Comparativo, gráfico e Últimos serviços). Todos leem a **mesma** consulta que retorna as 159 ordens.

Consulta única usada por todos os cards:
`supabase.from(origemOS(podeFinanceiro)).select("*")` → 159 linhas, filtradas em memória pelo período.

Dados reais conferidos no banco:
- 159 ordens, todas na mesma organização; jun 59 / jul 57 / ago 43.
- Soma de valores: R$ 13.040 (+ R$ 1.830 de scanner); 142 pagas; 29 ordens com valor 0.
- `despesas`: **0 registros**; `lancamento_itens`: apenas 6 linhas; meta mensal não definida.
- Nenhuma ordem com data de hoje (última é 21/08).

### Por que aparecem R$ 0,00 / 0 (causa de cada um)

| Indicador | Motivo real |
|---|---|
| Faturado hoje | Não há ordem lançada hoje — valor correto |
| Despesas | A tabela de despesas está vazia — valor correto |
| Meta do mês | Nunca foi definida em Configurações |
| Veículos em andamento | **Bug**: o valor está fixo como `"0"` no código, não calcula nada |
| Custo de peças / mão de obra | Só 6 itens cadastrados nas 159 ordens — reflete o banco |
| Tudo zerado de uma vez | Só acontece para usuário **sem** permissão financeira: nesse caso a leitura vai para a visão operacional, que não expõe valores (comportamento de segurança, correto) |

Conclusão: não há divergência de banco nem dados faltando. Há **um bug real** (veículos em andamento) e **um limite visual** (5 últimos serviços).

## Correção proposta (mínima, só front-end)

1. **Veículos em andamento**: calcular de verdade a partir das ordens do período com status operacional em aberto (`aprovado`, `em_servico`, `aguardando_peca`), em vez do `"0"` fixo. Rótulo continua seguindo o segmento da empresa.
2. **Últimos serviços**: mostrar até **10** registros (hoje 5) e adicionar link "Ver todas as ordens" para `/ordens`.
3. **Clareza do período**: o card "Total de serviços" passa a exibir no subtítulo o período somado ("Todo o período" ou a faixa de datas), para 43 nunca parecer o total geral. O filtro continua igual: mês atual (padrão), períodos personalizados e Todo o período.
4. **Cards sem dado**: quando Despesas = 0 e não há nenhuma despesa cadastrada, o subtítulo passa a dizer "Nenhuma despesa lançada"; Meta continua indicando "Defina em Configurações". Sem números inventados.
5. Gráfico de faturamento por mês continua usando exclusivamente os lançamentos reais (nenhuma mudança de fonte).

## Detalhes técnicos

- Arquivo alterado: `src/routes/index.tsx` (apenas cálculo do card `veiculos`, `slice(0,10)` em `ultimos`, subtítulos e link para `/ordens`).
- Possível uso de `STATUS_RECEITA`/status operacionais já existentes em `src/lib/os-status.ts`; nenhuma nova consulta ao banco.
- Sem migration, seed, delete, mudança de RLS, `organization_id`, autenticação, Asaas ou pagamentos.
