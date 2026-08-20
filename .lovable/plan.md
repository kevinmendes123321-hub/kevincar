# Controle de Assinantes (multi-oficina)

Transformar o sistema em multi-oficina e criar o painel do administrador geral, sem perder nenhum dado atual (1 cliente, 7 veículos, 7 lançamentos, 1 configuração de emergência ficam na oficina "Kevin Car").

## 1. Base no banco

Novas tabelas:
- `organizations` — oficina: nome, responsável, telefone, e-mail, criada em.
- `organization_members` — liga cada usuário a uma oficina com papel `owner` ou `staff`.
- `app_roles` (`super_admin`) em tabela separada de papéis globais, com função de verificação segura no banco (evita escalonamento de privilégio).
- `subscriptions` — uma por oficina: plano (Básico/Profissional/Premium), status (Teste/Ativa/Vencida/Suspensa/Cancelada), valor mensal, início, vencimento, próxima cobrança, fim do teste, criada/atualizada em. Campos extras já preparados para pagamento futuro (id externo do provedor, referência de cobrança).
- `subscription_history` — oficina, ação, plano anterior/novo, status anterior/novo, data, administrador responsável.
- `plan_features` — tabela central que diz o que cada plano libera (preenchida com um conjunto inicial; o detalhamento fica para a próxima etapa).

Tabelas existentes (`clientes`, `veiculos`, `servicos_veiculo`, `lancamentos`, `chamados_emergencia`, `emergencia_config`, `push_subscriptions`) recebem `organization_id` obrigatório, com chave estrangeira. Os registros atuais são migrados para a oficina "Kevin Car" na mesma migração.

## 2. Segurança (RLS)

As políticas abertas de hoje (`using true` para qualquer visitante) são substituídas por:
- membro da oficina enxerga e altera apenas linhas com o `organization_id` dele;
- administrador geral enxerga tudo;
- ninguém consegue trocar o ID pelo navegador: o `organization_id` é derivado no banco/servidor a partir do usuário logado, nunca do que o cliente envia.

Exceção mantida: a página pública `/emergencia` continua funcionando por token, agora atendida por funções de servidor com chave privilegiada em vez de acesso público direto às tabelas.

Sua conta atual vira administrador geral e dona da oficina Kevin Car.

## 3. Página "Controle de Assinantes"

Rota nova no menu, visível só para o administrador geral e protegida também no servidor (URL direta não abre para os demais).

- Cards no topo: total de assinantes, ativas, em teste, vencidas, suspensas e receita mensal (soma das ativas), calculados direto do banco.
- Tabela responsiva: Oficina, Responsável, Telefone, Plano, Status, Valor, Próximo vencimento, Cadastro, Ações — com cores por status (ativa verde, teste azul, vencida vermelha, suspensa laranja, cancelada cinza). No celular vira lista de cards.
- Busca em tempo real por oficina, responsável, telefone ou e-mail; filtros por plano e por status.
- Clique na linha abre um painel de detalhes: dados da oficina e do responsável, plano, status, valor, início, próximo vencimento, quantidade de usuários, data de criação e histórico de alterações.
- Ações: ativar, suspender, cancelar, renovar (empurra o vencimento), alterar plano e editar (valor, vencimento, dados). Ações críticas pedem confirmação ("Tem certeza que deseja suspender esta assinatura?"). Toda ação grava no histórico.
- Cadastro de nova oficina/assinatura pelo próprio painel.

## 4. Verificação de assinatura (sem bloquear ainda)

Um único ponto central no servidor devolve `organization_id`, status da assinatura e plano do usuário logado, e diz quais recursos estão liberados segundo `plan_features`. A tela "Sua assinatura está vencida" com botão "Renovar assinatura" é criada e testável, mas o bloqueio automático fica desligado nesta etapa, conforme você pediu — nenhum dado é apagado em nenhum cenário.

## 5. Detalhes técnicos

- Papéis em tabela própria + função `security definer` para checagem, nunca em coluna de perfil.
- Todas as leituras/escritas administrativas passam por funções de servidor autenticadas; o painel nunca decide permissão apenas no frontend.
- Migrações incluem `GRANT` para os papéis corretos em cada tabela nova.
- Telas atuais (clientes, veículos, ordens, dashboard, emergências) passam a filtrar pela oficina do usuário; nenhuma mudança visual ou de fluxo nelas.
