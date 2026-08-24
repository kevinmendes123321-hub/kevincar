# Plano: Proteção Nativa Cloudflare Turnstile no Supabase Auth

Este plano descreve a migração da proteção de captcha atual (baseada em uma rota de API personalizada) para a integração nativa do Supabase Auth, garantindo que tentativas diretas contra a API sejam bloqueadas.

## Etapa Prévia Obrigatória (Ação do Usuário)
Para que a integração nativa funcione, o usuário deve configurar o segredo no painel do Supabase, pois o agente não tem acesso a essa interface:
1. Vá para o painel do seu projeto no Supabase.
2. Navegue até **Authentication** > **Providers** > **Email**.
3. Ative a opção **Confirm captcha** (ou similar).
4. Insira a sua **Cloudflare Turnstile Secret Key** (`0x4AAAAAAEZkF8rk6qAZy281WxGEbhVEP3U`).
5. Clique em **Save**.

## Mudanças Técnicas

### 1. Atualização do Login
Modificar `src/components/auth-gate.tsx` para:
- Remover a chamada à rota `/api/public/validate-captcha`.
- Passar o `captchaToken` diretamente na função `supabase.auth.signInWithPassword` dentro do objeto `options`.
- Manter o bloqueio do botão "Entrar" até que o widget do Turnstile seja resolvido.

### 2. Fluxos Adicionais
Ao ativar o captcha nativo no Supabase, os seguintes fluxos também podem exigir o token:
- **Criação de Conta (`src/routes/criar-conta.tsx`):** Adicionar o widget Turnstile na última etapa do cadastro e passar o token em `supabase.auth.signInWithPassword` (chamado após o registro bem-sucedido).
- **Recuperação de Senha (`src/routes/recuperar-senha.tsx`):** Adicionar o widget Turnstile e passar o token em `supabase.auth.resetPasswordForEmail`.

### 3. Limpeza
- Remover o arquivo `src/routes/api/public/validate-captcha.ts` após confirmar que a integração nativa está operacional.
- Remover as referências de segredos do ambiente que não são mais necessárias para o código do app.

## Verificação e Testes
1. **Teste de Login:** Validar que o login via interface continua funcionando.
2. **Bloqueio de API:** Tentar uma chamada via script para o endpoint do Supabase Auth sem o token de captcha e confirmar o erro `400 Bad Request` com mensagem de captcha obrigatório.
3. **Teste de Expiração:** Verificar se o Supabase recusa tokens expirados ou reutilizados.

## Segurança
A `Secret Key` não será mais manipulada pelo código da aplicação, ficando armazenada exclusivamente no ambiente seguro do Supabase Auth.
