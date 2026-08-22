# Login falha só na Vercel — diagnóstico

## Causa provável

A build da Vercel está apontando para **outro projeto Supabase**, não para o banco do Gestor Pro.

O erro do navegador mostra a chamada de login indo para:

```text
POST https://bavkxs....supabase.co/auth/v1/token?grant_type=password  → 400
```

O projeto real do Gestor Pro (o que tem seu usuário, a organização Kevin Car, a assinatura Premium e os 159 lançamentos) é outro — o host começa com `dmzlqik...`, como está no `.env` do projeto.

Logar num projeto Supabase onde o usuário não existe retorna exatamente `invalid_credentials` / 400. Não é senha, não é domínio, não é PWA.

## Evidência encontrada no código

| Arquivo / linha | O que mostra |
|---|---|
| `src/integrations/supabase/client.ts:33-34` | A URL e a chave vêm **só** de `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY` (com fallback para as versões de servidor). Nada mais. |
| `.env:3,6` | O projeto correto é `https://dmzlqikfqlclsrtgovok.supabase.co`. |
| busca por `bavkxs` em todo o repositório | **zero ocorrências** — esse host não vem do código, só pode vir de variável de ambiente da Vercel. |
| `src/components/auth-gate.tsx:138` e `src/routes/criar-conta.tsx:217` | O login chama `signInWithPassword` direto com e-mail (com `trim()`) e senha. Não há transformação, reescrita ou credencial alternativa. |
| busca por lógica de hostname/origin no login | Nenhuma. Não existe nenhum caminho de código que mude o comportamento por domínio. |

Também não há diferença entre o build do Lovable e o da Vercel: o mesmo `vite.config.ts` e o mesmo cliente são usados nos dois. A única diferença é o valor das variáveis.

Sobre redirect URLs do Supabase Auth: elas afetam OAuth, magic link e recuperação de senha — **não** afetam login com e-mail e senha. Não é a causa deste erro.

## O que precisa ser corrigido (na Vercel, não no código)

Nenhuma alteração de código é necessária.

1. Na Vercel → Settings → Environment Variables, abrir `VITE_SUPABASE_URL` e conferir o valor em **Production e Preview**. Ele precisa ser exatamente a URL do projeto atual do Gestor Pro (a que começa com `dmzlqik`), não a `bavkxs...`.
2. Corrigir também, com os valores do **mesmo** projeto: `SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_SERVICE_ROLE_KEY`. Chave de um projeto com URL de outro também dá 400.
3. Redeploy — variável só passa a valer no próximo build (a `VITE_` é embutida no bundle em tempo de build; por isso o site continua chamando o host antigo até rebuildar).
4. Depois do deploy, abrir gestorpro.com, tentar o login e conferir no navegador que a chamada agora vai para o host `dmzlqik...`.

## O que não será tocado

Banco, tabelas, RLS, subscriptions, organizações, os 159 lançamentos, Asaas, preços, autenticação estrutural e qualquer arquivo do projeto. Nenhuma migration, nenhum commit, nenhum deploy feito por mim.

## Ressalva honesta

Não tenho acesso ao painel da Vercel, então não consigo ler nem corrigir o valor das variáveis lá — esse passo é seu. Posso validar o resultado depois do redeploy.
