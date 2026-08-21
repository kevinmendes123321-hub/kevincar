# Correções críticas 1 e 2

Somente os dois itens críticos da auditoria. Itens 3 a 6 ficam intocados.

## 1. Isolamento do armazenamento de arquivos

Situação verificada agora: o bucket `emergencia` tem duas políticas abertas (`SELECT` e `ALL`) que valem para qualquer usuário logado, sem filtro por empresa. O bucket é privado e, hoje, está vazio (0 arquivos, 0 anexos de OS registrados) — então não há arquivo a migrar, mas nada será apagado.

Também confirmei que **nenhuma tela acessa o armazenamento diretamente**: todo upload, link e exclusão passa por funções de servidor (`os-anexos.functions.ts`, `emergencia.functions.ts`, `portal.functions.ts`) que usam a chave administrativa e já validam a empresa pelo banco antes de gerar o link temporário de 5 minutos.

Correção proposta (migration, sem tocar em arquivos existentes):

- Remover as duas políticas amplas do bucket.
- Criar políticas estritas, apenas de leitura, ligando cada arquivo à empresa dona pelo próprio caminho:
  - `os/<id-da-OS>/...` → liberado só para quem tem acesso à empresa daquela OS (via `lancamentos` + `can_access_org`).
  - `fotos/...` e `comprovantes/...` → liberados só para a empresa dona do chamado correspondente (via `chamados_emergencia`).
- Nenhuma permissão de gravação, sobrescrita ou exclusão para usuários logados nem para visitantes: isso continua exclusivo das funções de servidor.

Resultado: mesmo que alguém adivinhe um caminho, o banco recusa o acesso se o arquivo não for da empresa dele. Uploads e visualizações atuais continuam funcionando, porque passam pelo servidor.

Teste com duas empresas: criar uma OS com foto em cada uma das duas empresas de teste e, autenticado como membro da empresa A, tentar ler/baixar/apagar o arquivo da empresa B — deve falhar; o próprio deve funcionar. O teste roda simulando as duas sessões no banco e, em seguida, pela tela de fotos da OS.

## 2. Link de confirmação do agendamento sem login

Em `src/routes/__root.tsx` a lista de rotas públicas inclui `/acompanhar`, mas não `/confirmar`. Por isso o link enviado ao cliente por WhatsApp cai na tela de login.

Correção: acrescentar uma linha à mesma lista, liberando `/confirmar`. Nada além disso muda.

A segurança já existente é preservada: o link continua usando um token aleatório, a rota devolve só os campos mínimos do atendimento, e confirmar/cancelar continua validado dentro do banco (status, prazo de cancelamento, plano ativo).

Teste: abrir o link `/confirmar/<token>` em navegador sem sessão e confirmar que a página carrega, mostra os dados do agendamento e permite confirmar/cancelar.

## Detalhes técnicos

- Migration nova em `supabase/migrations/`: `DROP POLICY` das duas políticas atuais de `storage.objects` do bucket `emergencia` e `CREATE POLICY` de `SELECT` para `authenticated`, com `bucket_id = 'emergencia'` mais checagem de propriedade por `split_part(name, '/', 2)::uuid` contra `lancamentos` / `chamados_emergencia`, usando `can_access_org`.
- Arquivo alterado: `src/routes/__root.tsx` (uma linha em `publico`).
- Sem alteração em `os-anexos.functions.ts`, `emergencia.functions.ts` ou `portal.functions.ts` — a chave de serviço ignora RLS por definição.

## Relatório final

Ao terminar, informo: migrations/políticas alteradas, arquivos alterados, como ficou o isolamento, resultado do teste entre duas empresas e resultado do teste do link sem login. Depois paro e aguardo aprovação.
