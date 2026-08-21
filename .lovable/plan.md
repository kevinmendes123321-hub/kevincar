# Link público de acesso ao sistema (sem login)

Objetivo: gerar um endereço secreto que, ao ser aberto, entra direto no sistema da Kevin Car (Dashboard, Clientes, Veículos, Ordens, etc.) sem pedir e‑mail nem senha.

Aviso importante: qualquer pessoa com o link vê os dados reais da oficina. Por isso o link terá um código secreto longo e poderá ser revogado a qualquer momento.

## Como vai funcionar

1. O sistema cria um "usuário convidado" interno ligado à sua oficina.
2. Você recebe um link do tipo `https://kevincar.lovable.app/acesso/<código-secreto>`.
3. Quem abrir esse link entra automaticamente no sistema como esse convidado e cai no Dashboard.
4. Em Configurações aparece um bloco "Link de acesso público" com: link atual, botão Copiar, botão Gerar novo link (invalida o anterior) e botão Desativar.

## Permissões do convidado

- Padrão: acesso total de leitura e uso normal do sistema (Dashboard, Ordens, Clientes, Veículos, Serviços, Relatórios).
- Bloqueado sempre: painel de assinantes/super admin, configurações de conta, exclusão de organização.
- Opção no painel para marcar o link como "somente leitura" (esconde botões de criar/editar/excluir).

## Detalhes técnicos

- Nova tabela `public.acesso_publico`: `id`, `organization_id`, `token_hash`, `somente_leitura`, `ativo`, `criado_em`, `ultimo_acesso`. RLS + GRANTs; leitura apenas por membros da org; validação do token feita em server function (service role), nunca no cliente.
- Server function `criarLinkPublico` / `revogarLinkPublico` (protegidas por `requireSupabaseAuth` + permissão de dono da oficina). O token é gerado no servidor, exibido uma vez e guardado como hash.
- Server function pública `entrarComToken`: valida o hash, e devolve uma sessão do usuário convidado da organização (usuário criado sob demanda via Auth Admin, e‑mail interno `convidado+<org>@kevincar.local`, senha aleatória guardada só no servidor). Assim o RLS continua funcionando normalmente por organização.
- Nova rota pública `src/routes/acesso.$token.tsx`: chama `entrarComToken`, aplica a sessão no cliente com `supabase.auth.setSession` e redireciona para `/`. Em caso de token inválido/revogado mostra "Link expirado".
- `AuthGate` e `use-acesso` passam a reconhecer o papel `convidado` para esconder Assinantes/Configurações sensíveis e, no modo somente leitura, ocultar ações de escrita.
- Registro de acesso: atualiza `ultimo_acesso` a cada entrada, para você saber se o link está sendo usado.

## Entrega

Ao final eu te envio o link pronto no chat para você copiar e compartilhar.
