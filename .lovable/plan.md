# Auditoria — Hospedar o frontend do Gestor Pro na Vercel

Somente auditoria e preparação. Nada foi alterado, migrado ou desligado. O site atual continua no ar.

## Correção importante sobre a arquitetura pretendida

O Gestor Pro **não é um site estático nem uma SPA**. É uma aplicação TanStack Start com renderização no servidor e **13 módulos de Server Functions** mais uma rota de API. A divisão "frontend na Vercel, resto no Lovable" não se aplica como imaginada: ao mover o app para a Vercel, você move junto **todo o código de servidor** — Server Functions, webhook do Asaas, chaves secretas e SSR.

O que realmente permanece no Lovable Cloud é apenas o **backend de dados**: banco Postgres, Auth, Storage e as funções/triggers/RLS do banco. Isso sim continua intocado, e o app na Vercel se conecta a ele exatamente como hoje.

Portanto:

```text
Vercel   →  site + SSR + Server Functions + webhook Asaas
Lovable  →  banco, Auth, Storage, RLS, funções e triggers do banco
```

## 1. Estrutura atual do projeto

- Framework: TanStack Start v1 + React 19 + Vite 8, Tailwind v4.
- Build: `vite build` (`npm run build`). Não há diretório de saída estático simples — o build gera bundle de cliente **e** um servidor.
- Alvo de servidor atual: Cloudflare Workers, via `nitro` configurado por `@lovable.dev/vite-tanstack-config`.
- Entrada de servidor customizada: `src/server.ts` (tratamento de erro de SSR).
- Server Functions: 13 arquivos em `src/lib/*.functions.ts` (agenda, assinaturas Asaas, convites, despesas, emergência, equipe, estoque, financeiro, onboarding, anexos de OS, leitura de placa, portal público).
- Rota de API pública: `src/routes/api/public/asaas-webhook.ts`.
- Middleware global em `src/start.ts`: CSRF + anexador de token Supabase.

### GitHub

O repositório atual **não é GitHub**: o `origin` aponta para o Git gerenciado do Lovable. Conectar o GitHub é a primeira etapa obrigatória, feita pelo botão GitHub dentro do Lovable — a Vercel precisa de um repositório GitHub para o deploy automático.

## 2. Compatibilidade com Vercel

| Item | Situação |
|---|---|
| Build com Vite | Compatível |
| SSR do TanStack Start | Precisa de adaptação: trocar o alvo do nitro de Cloudflare para Vercel |
| Server Functions | Compatível após a troca de alvo (viram funções serverless da Vercel) |
| Rota `/api/public/asaas-webhook` | Compatível após a troca de alvo |
| Cliente Supabase (browser e servidor) | Compatível diretamente |
| Auth Supabase | Compatível, mas exige adicionar a URL da Vercel nas URLs de redirecionamento |
| Storage (bucket `emergencia`) | Compatível diretamente — continua no Lovable |
| `vercel.json` para SPA routing | **Não se aplica**: o app tem SSR, um rewrite genérico para `index.html` quebraria todas as rotas de servidor e o webhook |
| Integração com IA (`LOVABLE_API_KEY`) | Requer atenção especial (ver riscos) |

## 3. Configuração de build na Vercel

- Framework Preset: **Other** (não escolher "Vite" — isso trata o projeto como estático e quebra o SSR).
- Install Command: `npm install` (ou `bun install`).
- Build Command: `npm run build`.
- Output Directory: deixar **em branco** — a saída é definida pelo nitro, não é uma pasta estática.
- É necessário ajustar o alvo do nitro para `vercel` no `vite.config.ts` antes do primeiro deploy. Sem isso o build gera um Worker da Cloudflare, que a Vercel não executa.

## 4. Variáveis de ambiente necessárias

Nenhum valor é mostrado aqui. Todos devem ser copiados das configurações atuais.

**Públicas (podem ir para o bundle do navegador, prefixo `VITE_`):**

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_PROJECT_ID`

Essas três já aparecem no código do cliente hoje e são publicáveis por natureza — a proteção real é a RLS.

**Somente servidor (nunca com prefixo `VITE_`):**

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_PROJECT_ID`
- `SUPABASE_SERVICE_ROLE_KEY` — chave administrativa, ignora RLS
- `ASAAS_API_KEY`
- `ASAAS_WEBHOOK_TOKEN`
- `ASAAS_ENV`
- `LOVABLE_API_KEY`
- `APP_URL` — precisa passar a valer a URL pública final

Na Vercel, marcar todas as de servidor como sensíveis e disponíveis apenas em runtime. Nenhuma delas pode ganhar prefixo `VITE_`, sob risco de vazar a chave de serviço e o token do Asaas no JavaScript do navegador.

**Atenção ao `APP_URL`**: ele monta os links de convite e de redefinição de senha em `src/lib/convites.functions.ts`. Se ficar apontando para o domínio antigo, os e-mails levarão o usuário para o site errado.

## 5. Rotas e redirecionamentos

- Não criar rewrite de SPA. As rotas de servidor precisam continuar sendo servidas pelo runtime.
- Rotas públicas que precisam continuar acessíveis sem login: `/inicio`, `/acompanhar/$token`, `/confirmar/$token`, `/emergencia`, `/emergencia/$token`, `/criar-conta`, `/recuperar-senha`, `/nova-senha`, `/termos`, `/privacidade`, e `/api/public/asaas-webhook`.
- Domínio: se `gestorpró.com` for apontado para a Vercel, o DNS precisa ser alterado — e nesse momento o endereço antigo deixa de servir o app.

## 6. Dependências do Lovable Cloud

| Recurso | Continua no Lovable? |
|---|---|
| Banco Postgres, RLS, funções, triggers, views | Sim, sem alteração |
| Supabase Auth e os 11 usuários | Sim, sem alteração |
| Storage (bucket `emergencia`) | Sim, sem alteração |
| Gateway de IA (`ai.gateway.lovable.dev`) | Requer atenção — ver riscos |
| Publicação/hospedagem do site | Passa para a Vercel |
| Relato de erros do editor (`lovable-error-reporting.ts`) | Fica inativo fora do editor; inofensivo |

## 7. Impacto no Auth

Nada muda no banco nem nos usuários. O que muda é a **origem** das requisições:

- Adicionar a URL da Vercel (e o domínio final) em Site URL e Redirect URLs nas configurações de autenticação.
- Login e criar conta funcionam sem mudança de código — usam a origem atual do navegador.
- Recuperar senha usa `window.location.origin`, então se ajusta sozinho, desde que a URL esteja autorizada nas configurações de Auth.
- Convites e reset disparados pelo servidor usam `APP_URL` — precisa ser atualizada manualmente.
- IDs de usuário não mudam. Nenhum vínculo se quebra.

## 8. Impacto no Asaas

O webhook **faz parte do próprio app** (`/api/public/asaas-webhook`). Ao trocar de hospedagem, o endereço dele muda junto.

- Enquanto o painel do Asaas apontar para o endereço antigo, os pagamentos confirmados chegam no app antigo.
- Se o app antigo permanecer no ar durante a transição, nada se perde: ele grava em `asaas_webhook_eventos` com idempotência e atualiza o mesmo banco.
- Só reconfigure a URL no Asaas **depois** que a Vercel estiver validada. E, ao reconfigurar, confirme que `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` e `ASAAS_ENV` já estão definidas na Vercel — sem elas o endpoint responde 503 e as cobranças param de ser confirmadas.

## 9. Passo a passo para publicar

1. Conectar o projeto ao GitHub pelo próprio Lovable e confirmar que o código subiu.
2. Ajustar o alvo do nitro de Cloudflare para Vercel no `vite.config.ts` (única alteração de código necessária).
3. Criar o projeto na Vercel importando o repositório GitHub, com preset **Other** e Output Directory vazio.
4. Cadastrar todas as variáveis da seção 4 na Vercel, respeitando a separação pública/secreta.
5. Fazer o primeiro deploy e testar na URL `.vercel.app`, com o site antigo ainda no ar.
6. Adicionar a URL da Vercel às Redirect URLs do Auth.
7. Testar de ponta a ponta: login, criar conta, recuperar senha, criação de OS, upload de anexo, link público de acompanhamento, agenda e leitura de placa.
8. Definir `APP_URL` com a URL definitiva e testar um convite real.
9. Só então apontar o domínio para a Vercel e reconfigurar o webhook no painel Asaas.
10. Manter o site antigo funcionando por algumas semanas como rede de segurança.

## 10. Riscos encontrados

1. **`LOVABLE_API_KEY` é provisionada pela plataforma Lovable.** A leitura de placa por foto (`src/lib/placa.functions.ts`) chama `ai.gateway.lovable.dev` com essa chave. Fora do Lovable ela pode não ser válida ou não ser renovada — o recurso passaria a responder "IA não configurada". Precisa ser confirmado antes da troca, e pode exigir uma chave de IA própria.
2. **Preset errado na Vercel.** Escolher "Vite" ou definir Output Directory transforma o app em site estático: todas as Server Functions e o webhook do Asaas param, e o app fica em tela branca nas rotas com dados.
3. **`vercel.json` com rewrite de SPA** teria o mesmo efeito destrutivo. Não usar.
4. **Vazamento de segredo por prefixo.** Qualquer variável secreta cadastrada como `VITE_*` vai parar no JavaScript público. `SUPABASE_SERVICE_ROLE_KEY` exposta permite ler e alterar todos os dados de todas as oficinas, ignorando RLS.
5. **Janela do webhook Asaas.** Entre trocar o DNS e reconfigurar o Asaas, confirmações de pagamento podem bater em endereço inválido. Manter o app antigo no ar elimina esse risco.
6. **`APP_URL` desatualizada** gera convites e resets apontando para o domínio errado — falha silenciosa, sem erro visível.
7. **Diferença de runtime.** Hoje o servidor roda em Cloudflare Workers; na Vercel roda em outro ambiente. Diferenças de comportamento só aparecem em produção, por isso o teste completo na URL `.vercel.app` antes de apontar o domínio é obrigatório.
8. **Perda das facilidades do editor.** Depois da troca, publicar passa a depender do fluxo GitHub → Vercel; o botão de publicar do Lovable deixa de ser o caminho de produção.

## Ponto a decidir antes de seguir

Vale confirmar o motivo da mudança. Se for **domínio, performance ou controle de deploy**, a Vercel entrega isso. Se for para **separar frontend de backend**, o ganho é menor do que parece: o app é integrado e o servidor vai junto de qualquer forma.
