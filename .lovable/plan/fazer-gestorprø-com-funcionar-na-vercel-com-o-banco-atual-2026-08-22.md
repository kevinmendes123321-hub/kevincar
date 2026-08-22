# Fazer gestorprø.com funcionar na Vercel com o banco atual

Decisões confirmadas: o domínio fica na Vercel, o banco continua sendo o mesmo já em produção (nada de migrar), e você vai colar a lista de nomes de variáveis já cadastradas para eu conferir.

## Por que kevincar.lovable.app mostra dados e gestorprø.com não

Não é problema de banco nem de código. O app lê os dados por **server functions**, e toda server function passa por `src/integrations/supabase/auth-middleware.ts` (linhas 36-47). Se `SUPABASE_URL` ou `SUPABASE_PUBLISHABLE_KEY` não existirem **no servidor**, o middleware lança erro antes de qualquer consulta — resultado: telas vazias e "não foi possível carregar sua assinatura", mesmo com a assinatura Premium ativa e as 159 OS intactas.

No Lovable essas variáveis já existem. Na Vercel, se só as `VITE_` estiverem cadastradas, o navegador conecta mas o servidor não — exatamente o sintoma descrito.

Detalhe importante: `VITE_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_PUBLISHABLE_KEY` recebem **o mesmo valor**, mas são duas variáveis distintas (uma vai para o bundle em build, a outra é lida em runtime pelo servidor). Cadastrar só uma não resolve.

## Variáveis que precisam existir na Vercel

Todas em **Production e Preview**. Valores vêm do backend atual do Gestor Pro — nada inventado.

### Frontend (vão para o navegador, é o esperado)

| Nome | Valor |
|---|---|
| `VITE_SUPABASE_URL` | URL do projeto Supabase atual |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | chave publicável (`sb_publishable_...`) |

### Servidor (nunca com prefixo `VITE_`)

| Nome | Valor | Observação |
|---|---|---|
| `SUPABASE_URL` | mesma URL acima | sem ela, nenhum dado carrega |
| `SUPABASE_PUBLISHABLE_KEY` | mesma chave publicável acima | sem ela, nenhum dado carrega |
| `SUPABASE_SERVICE_ROLE_KEY` | chave service role do projeto | usada em operações administrativas |
| `ASAAS_API_KEY` | painel do Asaas (produção em Production, sandbox em Preview) | |
| `ASAAS_WEBHOOK_TOKEN` | token do webhook no painel do Asaas | |
| `ASAAS_ENV` | `production` em Production, `sandbox` em Preview | |
| `APP_URL` | `https://gestorprø.com` em Production; a URL da Vercel em Preview | usada nos links de convite |
| `LOVABLE_API_KEY` | opcional | só a leitura de placa por foto depende dela |

`VITE_SUPABASE_PROJECT_ID` aparece no `.env` local mas nenhuma linha de código a lê — não precisa cadastrar. `VITE_APP_URL` também não: use apenas `APP_URL`.

## Configuração do projeto na Vercel

| Campo | Valor |
|---|---|
| Framework Preset | **Other** |
| Build Command | `npm run build` |
| Output Directory | **deixar em branco** |
| Node.js Version | 22.x |

Marcar "Vite" como preset ou preencher Output Directory transforma o app em site estático e derruba SSR, server functions e o webhook do Asaas — é uma das causas possíveis de "sem dados" mesmo com as variáveis certas.

## Passos

1. Você cola aqui **somente os nomes** das variáveis cadastradas na Vercel (nunca os valores). Eu comparo com a tabela acima e digo exatamente o que falta.
2. Você cadastra as faltantes em Production e Preview, com os valores do backend atual.
3. Você confere Framework Preset, Build Command e Output Directory conforme a tabela.
4. Redeploy na Vercel (o cadastro de variável só vale a partir do próximo build).
5. Depois do deploy, eu verifico do meu lado que o site responde e que a rota `/api/public/asaas-webhook` continua registrada, e você abre `/plano` e o Dashboard para confirmar a assinatura Premium e as 159 OS.
6. Confirmar que a URL do webhook cadastrada no painel do Asaas aponta para o domínio que ficará ativo.

## Sobre o código

Nenhuma alteração de código é necessária nem será feita. `vite.config.ts`, `src/server.ts` e `src/start.ts` são agnósticos de plataforma, e o build já detecta o alvo Vercel sozinho. Nenhum `vercel.json` será criado — escrito à mão, ele costuma sequestrar `/api/*` e as rotas SSR.

## O que não será tocado

Banco, tabelas, RLS, subscriptions, organizações, os 159 lançamentos, Asaas, preços, regras de negócio e autenticação estrutural. Nenhuma migration, nenhum commit e nenhum deploy feito por mim.

## Ressalva honesta

Não tenho acesso ao painel da Vercel nem consigo criar variáveis lá — esse passo é manual seu. Também não consigo ver a `SUPABASE_SERVICE_ROLE_KEY`, que não é exposta pelo Lovable Cloud; ela precisa vir do painel do Supabase. Meu papel aqui é conferir os nomes, apontar o que falta e validar o resultado depois do deploy.
