# Migração para Vercel — gap da SUPABASE_SERVICE_ROLE_KEY

## O que foi confirmado

- Variáveis públicas (`VITE_SUPABASE_*`) estão no arquivo `.env` do projeto e podem ser copiadas diretamente.
- Secrets gerenciados pelo usuário (`ASAAS_API_KEY`, `ASAAS_ENV`, `ASAAS_WEBHOOK_TOKEN`) estão no painel **Project Settings → Secrets** do Lovable.
- `LOVABLE_API_KEY` é managed — só pode ser rotacionada pela ferramenta própria, não pelo painel de Secrets.
- `APP_URL` não está cadastrada em nenhum lugar visível; deve ser criada manualmente na Vercel com a URL do deploy.
- `SUPABASE_SERVICE_ROLE_KEY` **não está disponível** no Lovable Cloud. Essa chave é mantida internamente pela plataforma e não é exposta aos usuários.

## Por que a service role key importa

A chave é usada em operações que precisam ignorar o RLS, como:
- Processamento do webhook do Asaas (`/api/public/asaas-webhook`).
- Convites de equipe e criação de usuários (`convites.functions.ts`).
- Qualquer função administrativa que usa `supabaseAdmin`.

Se ela não for configurada na Vercel, essas funcionalidades vão falhar com erro de permissão ou variável de ambiente ausente.

## Alternativas possíveis

### Opção A — permanecer no Lovable Cloud
Não migrar o frontend. Tudo continua funcionando exatamente como hoje, sem precisar da service role key.

### Opção B — migrar o frontend para Vercel sem a service role key
Possível, mas com limitações reais:
- Funcionalidades que dependem de `supabaseAdmin` vão parar de funcionar.
- O webhook do Asaas não conseguirá atualizar assinaturas automaticamente.
- Convites de equipe e criação de usuários podem falhar.

Essa opção só faz sentido se você aceitar desativar ou refatorar essas partes para não usarem RLS bypass.

### Opção C — migrar o backend para um Supabase próprio
Criar um projeto Supabase independente, onde você tenha acesso total, incluindo a `SUPABASE_SERVICE_ROLE_KEY`. Depois migrar os dados do Lovable Cloud para lá e apontar o frontend da Vercel para o novo backend.

Essa é a única opção que preserva 100% das funcionalidades e dá controle total, mas exige exportar/importar o banco, reconfigurar Auth, RLS, Storage e webhooks.

## Recomendação

Antes de prosseguir com a Vercel, decida qual das três opções acima você quer seguir. Se for a Opção C, o próximo passo é planejar a exportação do banco e a criação do projeto Supabase independente.
