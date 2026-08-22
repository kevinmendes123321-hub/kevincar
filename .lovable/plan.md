# Diagnóstico — /plano mostra "sem plano" com assinatura Premium ativa

Somente leitura. Nada foi alterado no banco, no Asaas, na Vercel ou no deploy.

## O que foi verificado

1. **De onde /plano tira a assinatura** — `src/routes/plano.tsx:43-56`. A tela usa **apenas** o hook `useAcesso()` (`src/hooks/use-acesso.ts:9-24`), que chama a server function `getContextoAcesso` (`src/lib/assinaturas.functions.ts:48-176`). Não há nenhuma consulta própria a `subscriptions` na tela.
2. **Qual organização/usuário a função usa** — `getContextoAcesso` roda com `requireSupabaseAuth`: usa o `auth.uid` do token enviado pelo navegador e busca a organização em `organization_members` por esse `user_id` (linhas 53-57). Depois consulta `subscriptions` **só por `organization_id`**, sem filtro de status, plano ou data (linhas 66-71).
3. **Dados no banco** — confirmados corretos: exatamente **1** linha em `subscriptions` para `b53637ae-…cc6b`, `plano = premium`, `status = ativa`, início 2026-08-20, vencimento 2027-08-20, `status_pagamento` nulo. As policies de leitura (`oficina ve propria assinatura` → `can_access_org`) e o `GRANT SELECT` para `authenticated` estão corretos. Não há nada na consulta que exclua a assinatura.
4. **Deploy publicado** — o bundle em produção (`assets/plano-DmXOukOv.js` e `assets/index-BLJRjWxX.js`) contém **exatamente a mesma lógica** do código atual: mesma cascata de mensagens e mesmo `useAcesso` com `retry: false`. Não é versão antiga.

## Causa

A tela **não está descartando a assinatura**: ela nunca recebe o contexto. Em `plano.tsx:117`, o cartão só aparece quando `status === "ativa" && planoEfetivo`. Quando a chamada de `getContextoAcesso` falha, `contexto` fica `null`, `status` fica `null` e a tela cai no último caso da cascata: **"Você ainda não tem um plano ativo."** (`plano.tsx:149`).

Por que só a /plano quebra e o Dashboard não: o Dashboard (`src/routes/index.tsx:123-150`) lê direto do banco pelo cliente do navegador (chaves `VITE_*`, RLS do próprio usuário) e não depende de nenhuma server function para os números. Já /plano depende 100% da server function que roda no servidor da Vercel.

Dois agravantes confirmados no código, que explicam por que o erro é invisível:

- `src/start.ts:6-19` — o `errorMiddleware` transforma qualquer falha (inclusive o `Response 401` lançado por `requireSupabaseAuth`, que não tem `statusCode`) numa **página HTML de erro com status 500**. O navegador recebe HTML onde esperava JSON.
- `src/hooks/use-acesso.ts:12-19` — a consulta usa `retry: false` e a tela não trata `isError`; o erro é engolido e vira "sem plano".
- Chamando o endpoint de produção `/_serverFn/e0b74cf1…` (id do `getContextoAcesso` no bundle publicado) sem sessão, a resposta é justamente `500` + HTML de erro, confirmando esse caminho.

O que ainda **não** dá para afirmar sem ver a chamada real feita pela sua sessão: se a falha vem de (a) token de sessão não anexado/expirado na chamada, ou (b) variáveis de servidor `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` ausentes na Vercel — `src/integrations/supabase/auth-middleware.ts:36-43` lança erro se faltarem, e nesse caso **toda** server function falha em produção enquanto o Dashboard continua funcionando. As duas hipóteses produzem exatamente o sintoma observado.

## Próximo passo sugerido (quando você autorizar)

1. **Confirmar qual das duas**: abrir gestorprø.com/plano logado, aba Rede, e ver a resposta da chamada `/_serverFn/e0b74cf1…` (status e corpo). Alternativa equivalente: conferir na Vercel se `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` estão definidas no ambiente de Production.
2. **Correção conforme o resultado**: repor as variáveis de servidor (se for o caso) e/ou ajustar o `errorMiddleware` para não transformar respostas de autenticação em HTML 500.
3. **Blindagem da tela** (independente da causa): quando `useAcesso` estiver em erro, /plano deve mostrar "Não foi possível carregar sua assinatura — tente novamente" em vez de afirmar que não há plano.

Nada disso foi implementado.
