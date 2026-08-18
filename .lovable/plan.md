# Corrigir o card "Faturado hoje"

## O que está acontecendo

Existem 3 lançamentos salvos com a data de hoje (18/08/2026), somando R$ 290 (R$ 230 de serviço + R$ 60 de scanner). Mesmo assim o card mostra zero.

Causa: as datas do banco são salvas só como dia (`2026-08-18`) e o app as interpreta como horário de Londres (meia-noite UTC). Em São Paulo isso vira 17/08 às 21h — ou seja, o sistema acha que o lançamento é de ontem. Por isso ele fica de fora do "Faturado hoje" e também pode escapar do primeiro/último dia do período filtrado.

## Correção

- Interpretar datas no formato `AAAA-MM-DD` como dia local (sem fuso), tanto no Dashboard quanto nas Ordens de serviço, para que 18/08 seja sempre 18/08.
- Com isso o card "Faturado hoje" passa a mostrar R$ 290, e os filtros de período param de perder lançamentos das datas de borda.

## Detalhes técnicos

- Em `src/routes/index.tsx`, trocar `parseISODate` por um parser local: para strings `^\d{4}-\d{2}-\d{2}`, usar `parse(value, "yyyy-MM-dd", new Date())` do date-fns em vez de `new Date(value)`.
- Verificar `src/routes/ordens.tsx` e aplicar o mesmo parser onde datas ISO são convertidas (ordenação, agrupamento e filtro por período).
- Nenhuma mudança de banco de dados ou de dados existentes.
