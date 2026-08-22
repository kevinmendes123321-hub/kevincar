# Diagnóstico de /plano em produção — o que foi medido

Nada foi alterado nesta etapa. Banco, RLS, assinaturas, organizações, lançamentos, Asaas e preços permanecem intactos.

Observação de infraestrutura: o app **não roda na Vercel**. O site publicado (`kevincar.lovable.app` e o domínio `gestorprø.com`) é servido pela hospedagem da Lovable em Cloudflare Workers. Por isso não existem "Runtime Logs da Vercel"; usei os logs de servidor da própria hospedagem.

## 1. Status HTTP real da server function

Chamadas reais feitas agora contra produção, no endpoint de `getContextoAcesso`
(`/_serverFn/e0b74cf1…`), nos dois domínios (`kevincar.lovable.app` e `gestorprø.com`) — resultado idêntico nos dois:

| Cenário | Status | Content-Type |
|---|---|---|
| Sem cabeçalhos de origem | **403** | `text/plain` ("Forbidden") |
| Com `Sec-Fetch-Site: same-origin` + `Origin`, sem token | **500** | `text/html` |
| Com `Sec-Fetch-Site` + `Origin` + token inválido | **500** | `text/html` |

Nos logs de servidor aparecem os dois padrões: `→ 403` e `→ 500`, sempre com o corpo da página HTML de erro.

Ou seja: **em nenhuma hipótese essa função devolve 401**. Toda falha de autenticação vira **500 HTML**.

## 2. Erro real e arquivo responsável

`src/integrations/supabase/auth-middleware.ts` (arquivo gerado) lança **`new Error("Unauthorized: …")`** — um erro comum, não um `Response`:

- linha ~57 `Unauthorized: No authorization header provided`
- linha ~61 `Unauthorized: Only Bearer tokens are supported`
- linha ~72 `Unauthorized: Invalid token`

A correção anterior em `src/start.ts` só repassa `error instanceof Response` ou objetos com `statusCode`. Como o middleware lança `Error` puro, **a correção não teve efeito nenhum sobre esse caminho** — o resultado continua 500 HTML.

Pior: o TanStack converte a exceção da server function em `Error: Internal Server Error` **antes** de chegar ao nosso `errorMiddleware`. Os logs de produção mostram exatamente isso, sem a mensagem original. Hoje é impossível, olhando os logs, distinguir entre:

- token ausente/expirado (falha de sessão),
- variável de servidor faltando (`SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`),
- erro dentro do handler (ex.: RPC `sincronizar_vencimento_assinatura` ou `is_super_admin`).

**Essa é a razão pela qual ainda não dá para afirmar a causa final** — a mensagem real é descartada antes de ser gravada.

## 3. O 403 e o CSRF

`src/start.ts` registra `createCsrfMiddleware` para server functions. Ele bloqueia com 403 qualquer requisição sem `Sec-Fetch-Site`, `Origin` e `Referer`. Isso explica os `→ 403` nos logs. Um navegador normal envia `Sec-Fetch-Site: same-origin` e passa; requisições sem esses cabeçalhos (proxy que os remove, chamada fora do navegador) são recusadas.

## 4. Dashboard x /plano

- **Dashboard**: consulta o banco direto do navegador com o cliente Supabase (`VITE_SUPABASE_*`), sessão do `localStorage`, protegido por RLS. Não passa por server function nenhuma. Por isso funciona.
- **/plano**: depende exclusivamente de `getContextoAcesso`, que exige um `Authorization: Bearer` anexado por `attachSupabaseAuth` no navegador e validado no servidor via `getClaims`. Qualquer falha nesse trajeto derruba a tela inteira.

Consequência: o Dashboard funcionar **não prova** que o token está sendo anexado às server functions — são caminhos de autenticação diferentes.

## 5. Classificação da causa

- Não é (c) URL/chave de servidor comprovadamente — mas também **não está descartado**, porque a mensagem que diria isso é engolida.
- Não é (d) SameSite de cookie: a autenticação aqui não usa cookie, usa header `Authorization`.
- É (e)+(f) de forma comprovada: middleware e server function transformam qualquer falha em 500 HTML sem log.
- Entre (a)/(b)/(c) e "erro dentro do handler", falta o dado decisivo.

## Correção mínima proposta (próxima etapa, só com sua aprovação)

Somente código do app. Nenhuma migration, nenhuma alteração de banco, RLS, Asaas, preços ou autenticação estrutural.

1. **Registrar o erro real** — adicionar em `src/start.ts` um `functionMiddleware` que envolve a chamada, faz `console.error` com a mensagem original e re-lança. Passa a aparecer nos logs se é "No authorization header", "Invalid token", "Missing Supabase environment variable(s)" ou erro de RPC.
2. **Converter falha de autenticação em 401 de verdade** — o mesmo middleware transforma erros iniciados por `Unauthorized:` em `Response('Unauthorized', { status: 401 })`, para o cliente distinguir "sessão expirada" de "falha do servidor".
3. **Tratar 401 na interface** — em `src/hooks/use-acesso.ts` / `src/routes/plano.tsx`, ao receber 401 tentar `supabase.auth.refreshSession()` uma vez e, persistindo, mostrar "Sua sessão expirou, entre novamente" com botão de login, em vez da mensagem genérica.
4. **Publicar e reler os logs** com você acessando `/plano` autenticado. Aí sim teremos a mensagem exata e aplicamos a correção definitiva (que pode ser tão simples quanto renovar o token, ou repor uma variável de servidor).

Opcional, se quiser blindar a tela: fazer `/plano` ler a assinatura também pelo cliente Supabase do navegador (mesmo caminho do Dashboard, protegido por RLS) como reserva quando a server function falhar.
