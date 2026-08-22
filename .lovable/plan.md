# Preparar o Gestor Pro para rodar na Vercel

## Descoberta principal: quase nada precisa mudar no código

Ao inspecionar o pacote de configuração de build (`@lovable.dev/vite-tanstack-config`), o comportamento documentado do Nitro é:

- Dentro de um build do Lovable, a variável interna `LOVABLE_NITRO_PRESET` fixa o alvo Cloudflare.
- **Fora** do Lovable, vale a autodetecção do Nitro, que já reconhece Vercel, Netlify e Cloudflare Pages automaticamente.

Ou seja: ao rodar na Vercel, o build **já gera saída Vercel Serverless/SSR sozinho**. Fixar `preset: "vercel"` no `vite.config.ts` seria redundante e criaria um risco real — se algum dia esse arquivo for usado noutro ambiente, o alvo ficaria errado e travado.

Recomendação: **não alterar `vite.config.ts`**. A adaptação de runtime é feita por variável de ambiente na Vercel, não por código.

## O que será feito

### 1. Nenhuma alteração em código de runtime

`vite.config.ts`, `src/server.ts` e `src/start.ts` ficam como estão. Todos são agnósticos de plataforma:

- `src/server.ts` só embrulha o handler padrão do TanStack Start para tratar erro de SSR — usa apenas a API `fetch(request)`, que a Vercel suporta.
- `src/start.ts` registra CSRF e o anexador de token Supabase — puro TanStack, sem dependência de plataforma.
- `vite.config.ts` delega ao pacote de configuração, que autodetecta o alvo.

SSR, Server Functions, middleware, rotas dinâmicas e `/api/public/asaas-webhook` continuam funcionando pelo mesmo caminho.

### 2. Nenhum `vercel.json`

Não será criado. O preset Vercel do Nitro já emite o roteamento correto. Qualquer `vercel.json` escrito à mão tem alta chance de sequestrar `/api/*` ou as rotas SSR — exatamente o que você proibiu.

### 3. Verificação de vazamento de segredo no bundle

Auditoria já feita no código atual, e o resultado é limpo:

- `SUPABASE_SERVICE_ROLE_KEY` só existe em `src/integrations/supabase/client.server.ts`, protegido pelo padrão `*.server.*` e importado sempre com `await import(...)` dentro de handlers.
- `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_ENV` só aparecem em `src/lib/asaas.server.ts`, `src/lib/checkout-pix.server.ts` e na rota de webhook — todos lidos dentro de handlers.
- `LOVABLE_API_KEY` é lida dentro do handler de `src/lib/placa.functions.ts`.
- `APP_URL` / `VITE_APP_URL` são lidas dentro de função de servidor em `src/lib/convites.functions.ts`.

Nenhum segredo é lido em escopo de módulo de arquivo alcançável pelo cliente. Nada a corrigir.

Único ajuste documental: `src/lib/convites.functions.ts` aceita `VITE_APP_URL` como alternativa a `APP_URL`. Isso não vaza segredo (é só uma URL), mas na Vercel o correto é cadastrar apenas `APP_URL`.

### 4. Leitura de placa por IA — confirmação

`src/lib/placa.functions.ts` continua intocada e **compila normalmente**. Não há dependência de build com o Lovable: é uma chamada `fetch` comum.

O risco é de execução, não de compilação: `LOVABLE_API_KEY` é provisionada pela plataforma Lovable e o endpoint `ai.gateway.lovable.dev` é serviço do Lovable. Fora dessa infraestrutura, a chave pode não ser aceita ou não ser renovada. O código já trata isso com elegância — retorna `{ ok: false, erro: "IA não configurada" }` em vez de quebrar. Na prática, **este é o único recurso que pode parar de funcionar na Vercel**: a leitura de placa por foto. Todo o resto do sistema é independente.

### 5. GitHub

O repositório hoje aponta para o Git gerenciado do Lovable, **não para o GitHub**. Nenhuma configuração alternativa será criada. Você precisa clicar na integração com GitHub dentro do Lovable antes de importar o projeto na Vercel.

### 6. Testes que serão executados

- `npm install`
- `npm run build` (build de produção completo)
- Verificação de tipos TypeScript
- Conferência de que nenhum `*.server.*` entrou no grafo do cliente
- Confirmação de que a rota `/api/public/asaas-webhook` está registrada na árvore de rotas

Se o build falhar, o erro será relatado — nenhuma lógica de negócio será alterada para forçar sucesso.

## Configuração exata na Vercel

| Campo | Valor |
|---|---|
| Framework Preset | **Other** |
| Install Command | `npm install` |
| Build Command | `npm run build` |
| Output Directory | **deixar em branco** |
| Node.js Version | 22.x |

Não marcar "Vite" como preset e não preencher Output Directory — qualquer um dos dois transforma o app em site estático e derruba SSR, Server Functions e o webhook.

## Variáveis para cadastrar manualmente na Vercel

**Públicas (vão para o navegador, é o esperado):**
`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`

**Somente servidor (nunca com prefixo `VITE_`):**
`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID`, `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ASAAS_ENV`, `LOVABLE_API_KEY`, `APP_URL`

Os valores devem ser copiados das configurações atuais do backend. `APP_URL` recebe a URL da Vercel enquanto estiver em teste.

## O que NÃO será tocado

Banco, RLS, migrations, funções, triggers, usuários, IDs, Storage, conexão do backend, webhook no painel Asaas, domínio e o site publicado hoje. Nenhum deploy será feito.

## Próximo passo manual seu

Conectar o GitHub pelo botão de integração dentro do Lovable. Só depois disso a Vercel consegue importar o projeto.
