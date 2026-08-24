# Plano de Implementação: Verificação "Não sou um robô" (Cloudflare Turnstile)

Adicionar proteção contra bots na tela de login do Gestor Pro utilizando o Cloudflare Turnstile, com validação no cliente e no servidor.

## Medidas de Segurança
- As chaves (Site Key e Secret Key) serão configuradas como segredos (variáveis de ambiente).
- A Secret Key nunca será exposta no navegador.
- A validação será obrigatória: o botão "Entrar" será bloqueado até a conclusão do desafio.
- O token será validado no servidor antes de qualquer tentativa de login.

## Alterações Técnicas

### 1. Configuração de Chaves
- Solicitar ao usuário a inclusão das chaves `TURNSTILE_SITE_KEY` e `TURNSTILE_SECRET_KEY` via ferramenta de secrets.

### 2. Nova Rota de API para Validação
- Criar `src/routes/api/public/validate-captcha.ts` para validar o token Turnstile junto à API da Cloudflare.

### 3. Componente Turnstile
- Criar `src/components/turnstile.tsx` como um wrapper para o widget da Cloudflare.

### 4. Integração na Tela de Login
- Modificar `src/components/auth-gate.tsx` (componente `LoginScreen`):
    - Incluir o widget Turnstile antes do botão "Entrar".
    - Adicionar estado para o token do captcha.
    - Bloquear o botão de submissão enquanto o token não estiver presente.
    - Chamar a API de validação no servidor no início da função `entrar`.

### 5. Estilo
- Garantir que o widget e as mensagens de erro sigam a identidade visual (verde/emerald) do sistema.

## Dependências
- `react-turnstile` ou script direto do Turnstile (preferível script direto para evitar dependências extras).

## Verificação das Chaves
Como as chaves não foram encontradas no `fetch_secrets`, informarei ao usuário que elas são necessárias:
- **SITE_KEY**: Usada no frontend para renderizar o widget.
- **SECRET_KEY**: Usada no backend para validar o token.
Instruções para obter: [Cloudflare Turnstile Dashboard](https://dash.cloudflare.com/?to=/:account/turnstile).
