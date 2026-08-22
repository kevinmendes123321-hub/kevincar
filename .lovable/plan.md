# Diagnóstico — variáveis de ambiente para hospedar o Gestor Pro na Vercel

Auditoria somente de leitura. Nenhum arquivo, banco, RLS, Asaas, preço ou regra de negócio foi alterado.

## O que o código realmente lê

Varredura completa de `process.env` e `import.meta.env` em `src/` e `vite.config.ts`. Estes são todos os nomes usados — não existe nenhum outro:

| Variável | Onde é lida | Frontend ou servidor |
|---|---|---|
| `VITE_SUPABASE_URL` | `src/integrations/supabase/client.ts:33` | frontend (navegador) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `src/integrations/supabase/client.ts:34` | frontend (navegador) |
| `SUPABASE_URL` | `auth-middleware.ts:36`, `client.server.ts:33`, fallback SSR em `client.ts:33` | servidor |
| `SUPABASE_PUBLISHABLE_KEY` | `auth-middleware.ts:37`, fallback SSR em `client.ts:34` | servidor |
| `SUPABASE_SERVICE_ROLE_KEY` | `client.server.ts:34` | servidor (segredo) |
| `ASAAS_API_KEY` | `src/lib/asaas.server.ts:32,41` | servidor (segredo) |
| `ASAAS_WEBHOOK_TOKEN` | `asaas.server.ts:37`, `routes/api/public/asaas-webhook.ts:13` | servidor (segredo) |
| `ASAAS_ENV` | `asaas.server.ts:18`, `asaas-webhook.server.ts:83` | servidor |
| `APP_URL` | `src/lib/convites.functions.ts:68` | servidor |
| `LOVABLE_API_KEY` | `src/lib/placa.functions.ts:41` | servidor |

Observações importantes:

- `VITE_SUPABASE_PROJECT_ID` existe no `.env` local mas **não é lido por nenhuma linha de código**. Cadastrar é opcional; a ausência não quebra nada.
- `VITE_APP_URL` é aceito apenas como alternativa a `APP_URL` (`convites.functions.ts:68`). Na Vercel, cadastre só `APP_URL` — a versão `VITE_` exporia a URL ao bundle sem necessidade.
- `SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PUBLISHABLE_KEY` recebem **o mesmo valor** (a chave publicável `sb_publishable_...`). São duas variáveis distintas porque uma é injetada no bundle em build e a outra é lida em runtime pelo servidor. Não substitua uma pela outra.
- O middleware de autenticação (`auth-middleware.ts:39-47`) derruba **toda** server function se `SUPABASE_URL` ou `SUPABASE_PUBLISHABLE_KEY` faltarem no servidor. É exatamente esse o sintoma de "não foi possível carregar sua assinatura" quando o ambiente está incompleto.
- Autenticação é por **bearer token** anexado pelo cliente (`auth-attacher.ts`), não por cookie. Portanto não há questão de SameSite/domínio de cookie: basta que as variáveis de servidor existam.

## Lista exata para cadastrar na Vercel

### Frontend (vão para o bundle do navegador — comportamento esperado)

| Nome | Origem do valor | Ambientes |
|---|---|---|
| `VITE_SUPABASE_URL` | URL do projeto Supabase do Gestor Pro (a mesma já em uso hoje) | Production + Preview |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | chave publicável do mesmo projeto Supabase | Production + Preview |

### Servidor (nunca com prefixo `VITE_`)

| Nome | Origem do valor | Ambientes |
|---|---|---|
| `SUPABASE_URL` | mesma URL acima | Production + Preview |
| `SUPABASE_PUBLISHABLE_KEY` | mesma chave publicável acima | Production + Preview |
| `SUPABASE_SERVICE_ROLE_KEY` | chave service role do projeto Supabase (segredo) | Production + Preview |
| `ASAAS_API_KEY` | painel do Asaas — chave de produção em Production; chave sandbox em Preview | Production + Preview (valores diferentes) |
| `ASAAS_WEBHOOK_TOKEN` | token do webhook configurado no painel do Asaas | Production + Preview (valores diferentes) |
| `ASAAS_ENV` | literal `production` em Production; `sandbox` em Preview | Production + Preview |
| `APP_URL` | URL pública do site (domínio final em Production; URL da Vercel em Preview) — usada nos links de convite | Production + Preview |
| `LOVABLE_API_KEY` | provisionada pela plataforma Lovable; só serve para a leitura de placa por foto | opcional, Production |

## Ressalvas honestas

- Não tenho acesso ao painel da Vercel, então não consigo listar quais variáveis já existem lá. A comparação precisa ser feita por você contra a tabela acima; posso conferir depois se você colar apenas os **nomes** cadastrados (nunca os valores).
- `SUPABASE_SERVICE_ROLE_KEY` não é acessível pelo Lovable Cloud. Esse valor precisa vir do painel do seu Supabase próprio.
- `LOVABLE_API_KEY` é serviço da Lovable. Fora da infraestrutura Lovable ela pode não ser aceita. O código já trata isso retornando "IA não configurada" em vez de quebrar — só a leitura de placa por foto deixa de funcionar.
- Enquanto o domínio `gestorprø.com` apontar para um deploy antigo na Vercel sem essas variáveis, o sintoma de assinatura não carregada continua, independentemente do código.

## Fora de escopo

Nenhuma migração, alteração de tabela, RLS, subscriptions, organizações, lançamentos, Asaas, preços ou autenticação estrutural. Nenhum commit e nenhum deploy.
