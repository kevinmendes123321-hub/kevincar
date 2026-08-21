# Etapa 1 — Estrutura SaaS, oficinas, segurança e permissões

Analisei o projeto e o banco antes de planejar. Boa parte da Etapa 1 **já está pronta** e será preservada. O plano abaixo só fecha as lacunas reais.

## O que já existe (não será recriado)

- Login, criar conta (3 etapas, teste grátis de 3 dias), recuperação de senha.
- Painel `/assinantes` completo: busca, filtros de plano/status, ativar, renovar, suspender, cancelar, editar, histórico, indicadores e receita mensal.
- Tabelas `organizations`, `organization_members` (papéis owner/staff), `app_roles` (super_admin), `subscriptions`, `subscription_history`, `plan_features`.
- Todas as tabelas operacionais (clientes, veículos, serviços, lançamentos, itens, catálogo, emergências, config, push) já têm `organization_id` obrigatório, preenchido por gatilho no banco (`set_org_id`) e protegidas por RLS com `can_access_org()`. O ID nunca vem do frontend.
- No cadastro, o usuário já vira `owner` da própria oficina automaticamente.
- Já existem duas oficinas com o mesmo nome ("joao bike") funcionando de forma independente — nomes repetidos já são permitidos.
- Todas as ações administrativas já gravam no histórico com ação, data e administrador.
- Receita mensal já soma apenas assinaturas com status "ativa" (teste/cancelada/suspensa/vencida ficam de fora).

## Lacunas encontradas (o que será feito)

### 1. CNPJ duplicado (hoje sem bloqueio)
A coluna `cnpj` existe mas não tem normalização nem restrição de unicidade — dá para cadastrar o mesmo CNPJ duas vezes.
- Nova coluna gerada `cnpj_digitos` (só números, derivada de `cnpj`) com índice único parcial (ignora nulos e vazios).
- Quando preenchido, o CNPJ precisa ter 14 dígitos; se não tiver, mensagem amigável "CNPJ inválido: informe os 14 dígitos.". Campo vazio continua permitido.
- Validação no cadastro público e no cadastro manual do painel: se já existir, mensagem amigável "Já existe uma oficina cadastrada com este CNPJ.".
- Campo CNPJ passa a ser aceito também no cadastro manual do painel (hoje só o público envia).
- Nenhum dado atual é afetado: os três registros existentes estão com CNPJ vazio.

### 2. Perfis e permissões (base ainda não existe)
Hoje só há `owner` e `staff`, sem permissões.
- Ampliar o tipo de papel para: `owner`, `gerente`, `mecanico`, `recepcao`, `financeiro` (mantendo `staff` para não quebrar registros atuais).
- Nova tabela `role_permissions` (papel → permissão), preenchida com a matriz base: ver/editar clientes, criar/editar OS, ver/editar financeiro, ver/editar estoque, gerenciar funcionários, alterar configurações.
- Função de banco `has_permission(permissao)` que resolve papel do usuário na oficina → permissão, usável em políticas RLS e nas funções de servidor.
- O contexto de acesso do app (`useAcesso`) passa a devolver papel e lista de permissões, para as próximas etapas usarem. Nenhuma tela é bloqueada agora — só a base fica pronta, sem mudar o que já funciona.

### 3. Proteção do painel global
A rota `/assinantes` já esconde o menu e mostra "acesso restrito" no frontend, e todas as funções de servidor do painel já exigem `is_super_admin`. Vou apenas confirmar por teste que acessar a URL direto com usuário comum não devolve dado nenhum (a proteção real está no servidor).

### 4. Diferenciar oficinas de mesmo nome no painel
Sem alterar o layout: responsável, telefone e e-mail já aparecem em colunas. Apenas confirmo que essas informações identificam corretamente cada oficina homônima.

## Testes que farei ao final

- A/B: entrar com usuário de cada oficina e confirmar vínculo e dados próprios.
- C: tentar cadastrar CNPJ repetido → bloqueado com mensagem.
- D: confirmar que nomes iguais continuam permitidos.
- E: tentar ler/alterar dados de outra oficina passando IDs manualmente → bloqueado pelo banco.
- F: usuário comum abrindo `/assinantes` → sem acesso e sem dados.
- G: administrador global continua gerenciando assinaturas.
- H: login, criar conta e recuperação de senha continuam funcionando.

## Detalhes técnicos

- Migrações apenas aditivas: nova coluna gerada + índice único, novos valores no enum `org_member_role`, nova tabela `role_permissions` com GRANTs (`select` para authenticated, `all` para service_role) e RLS, nova função `security definer` `has_permission`.
- Nenhum `DROP`, nenhum dado apagado, nenhuma política afrouxada.
- Validação de CNPJ feita no servidor (função de cadastro), não só no formulário.

Não avanço para a Etapa 2; ao terminar entrego o resumo em 10 itens que você pediu.
