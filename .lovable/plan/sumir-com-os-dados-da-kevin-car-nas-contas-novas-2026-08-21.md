# Sumir com os dados da Kevin Car nas contas novas

## O que está acontecendo

Verifiquei no banco: o isolamento está certo — a conta nova ("joao bike") tem 0 clientes e 0 lançamentos próprios. O que apareceu no dashboard dela são os serviços de **Junho, Julho e Agosto/2026 da Kevin Car**, que estão fixos dentro do código do sistema e por isso são exibidos para qualquer conta que entrar. O menu lateral também mostra fixo "Kevin Car — Oficina & Auto Elétrica".

## O que vou fazer

1. **Importar o histórico para a sua oficina**: os serviços de Jun/Jul/Ago viram lançamentos reais da Kevin Car no banco (data, veículo, placa, serviço, valor, pago). Você continua vendo tudo normalmente no dashboard e nas ordens de serviço.
2. **Remover o histórico fixo do código**: dashboard e ordens passam a mostrar só o que está no banco de cada oficina. Conta nova entra com o sistema zerado.
3. **Menu lateral com o nome da oficina logada**: no lugar de "Kevin Car" fixo, aparece o nome da empresa cadastrada na conta (com o segmento embaixo quando houver). A logo do sistema continua.
4. **Conferir depois de aplicar** que a conta nova abre o dashboard zerado e a sua conta mantém os totais de Jun/Jul/Ago iguais aos de hoje.

## Detalhes técnicos

- Migração de dados: INSERT dos registros de `src/lib/mock-data.ts` em `public.lancamentos` com `organization_id` da org "Kevin Car", mapeando `data`, `veiculo`, `placa`, `servico`, `descricao`, `valor`, `pago` (scanner = 0, salvo onde o mock já indica valor).
- Remover imports e o merge de mock em `src/routes/index.tsx` (KPIs, gráfico, faturado hoje, tabela) e em `src/routes/ordens.tsx`; manter apenas as queries do Supabase. `brl` sai de `mock-data.ts` para `src/lib/utils.ts` (usado também em `servicos.tsx`), e `src/lib/mock-data.ts` é excluído.
- `src/components/app-sidebar.tsx`: usa `useAcesso()` (já retorna `organizacao_nome`) para o título; subtítulo com `tipo_negocio` da organização — para isso `getContextoAcesso` passa a selecionar `organizations(nome, tipo_negocio, tipo_negocio_outro)`.
- Sem mudanças em RLS, policies ou no fluxo de cadastro/teste grátis.
