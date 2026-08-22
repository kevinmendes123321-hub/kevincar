# Corrigir /plano — assinatura ativa não é carregada

Sem tocar em banco, RLS, subscriptions, organizações, lançamentos, Asaas, preços, Dashboard ou autenticação estrutural. Nenhuma migration.

## Investigação já feita (somente leitura)

- `/plano` (`src/routes/plano.tsx`) depende exclusivamente de `useAcesso()` → server function `getContextoAcesso`. Não há consulta própria a `subscriptions`.
- No banco de produção a assinatura está correta: 1 linha, `premium`, `ativa`, 2026-08-20 → 2027-08-20; `plano_efetivo() = premium`; `org_ativa() = true`; grants e policies de leitura em ordem.
- O bundle publicado tem a mesma lógica do código atual (não é build velho).
- Chamando o endpoint da server function em produção, a resposta é **500 com página HTML de erro** em vez de JSON — porque o `errorMiddleware` (`src/start.ts:6-19`) só repassa erros que tenham `statusCode`; o `Response 401` lançado por `requireSupabaseAuth` não tem, então vira HTML 500.
- Com a resposta ilegível, `useAcesso` (`retry: false`) devolve `contexto = null`, `status = null`, e `plano.tsx:149` cai no texto "Você ainda não tem um plano ativo".
- O Dashboard não quebra porque lê direto do banco pelo cliente do navegador, sem passar por server function.

## Primeiro passo da execução (ainda leitura)

Conferir se as variáveis de servidor `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` existem no ambiente de produção (só a presença; nenhum valor será exibido). Se faltarem, `src/integrations/supabase/auth-middleware.ts:36-43` derruba **toda** server function — o que explica o sintoma por completo. Em seguida, chamar a função em produção com uma sessão válida para ver o status real (401, 500 ou 200).

## Correções a aplicar

1. `src/start.ts` — o `errorMiddleware` passa a repassar intacto qualquer `Response` lançado (401/403/redirects) e erros com `statusCode`; só falhas realmente inesperadas viram a página HTML 500. Assim o cliente recebe o 401 correto em vez de HTML.
2. `src/hooks/use-acesso.ts` — expor `erro`/`isError` de forma explícita, para diferenciar "falhou ao carregar" de "não tem assinatura".
3. `src/routes/plano.tsx` — três estados distintos no cartão "Situação atual": carregando; erro ("Não foi possível carregar sua assinatura. Tente novamente." com botão de tentar de novo); e o texto atual de ausência de plano apenas quando o contexto chegou de fato sem assinatura ativa.
4. A regra que reconhece Premium ativo (`status === "ativa" && planoEfetivo`) permanece inalterada.
5. Rodar verificação de tipos/build e conferir que não há erro.

## Relatório final

Ao terminar informo: causa confirmada, arquivos alterados, se alguma variável de ambiente estava ausente, e a confirmação de que nada de banco/dados/Asaas foi alterado.
