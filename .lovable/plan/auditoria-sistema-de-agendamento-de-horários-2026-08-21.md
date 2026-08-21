# Auditoria — Sistema de Agendamento de Horários

Verificação feita agora no código e no banco. Nada foi implementado nem alterado.

## A. O que já existe (reaproveitável)

- **Rota `/agenda`**: existe (`src/routes/agenda.tsx`), mas hoje só mostra "Em breve" dentro de `RecursoGate feature="agenda"`. O item já está no menu lateral.
- **Plano/recurso `agenda`**: já cadastrado em `src/lib/planos.ts` e na tabela `plan_features` (liberado em Profissional e Premium). Gates de interface (`RecursoGate`, `UpsellCard`) e de servidor (`exigirRecurso`) já prontos.
- **Clientes** (`clientes`) e **itens/veículos** (`veiculos`, com `tipo_item`, `nome_item`, `atributos`, placa opcional) — vínculo direto pronto e já genérico por segmento (`src/lib/segmento-item.ts`).
- **Serviços** (`servicos_catalogo`) — já possui a coluna **`tempo_estimado_min`**, exatamente o que a duração do agendamento precisa (hoje sem uso na interface).
- **Equipe** (`funcionarios`, com `ativo` e vínculo opcional a usuário) e o campo `responsavel_id` já usado nas OS.
- **Ordens de serviço** (`lancamentos` + `lancamento_itens`) com status operacional completo em `src/lib/os-status.ts` — base para "agendamento vira OS".
- **Multi-tenant**: `organization_id` em todas as tabelas, preenchido por gatilho `set_org_id()`, RLS com `can_access_org()`, papéis em `organization_members` e permissões em `role_permissions`.
- **WhatsApp**: `src/lib/os-mensagens.ts` (`mensagemOS`, `linkWhatsapp`) — reaproveitável para lembrete/confirmação de agendamento.
- **Link público seguro**: padrão `token_publico` + rota `/acompanhar/$token` (portal do cliente) — mesmo padrão serve para o cliente confirmar/cancelar um horário.
- **Calendário de UI**: `src/components/ui/calendar.tsx` já disponível.
- **PWA/push**: tabela `push_subscriptions` existe e `public/sw.js` está no projeto.

## B. Parcialmente pronto (precisa adaptar)

- `/agenda` é placeholder: rota, SEO e gate existem; falta todo o conteúdo.
- `tempo_estimado_min` existe mas nunca é preenchido nem exibido em `/servicos`.
- `push_subscriptions` existe, mas não há envio de notificação implementado (nenhuma função de push no código).
- Permissões: hoje existem `os.*`, `clientes.*`, `financeiro.*`, `estoque.*`, `funcionarios.gerenciar`, `configuracoes.editar`. Não há `agenda.*` — pode-se reaproveitar `os.criar`/`os.editar` no começo e criar permissões próprias depois.
- `lancamentos.data` é `date` (sem hora), então a OS não serve como agenda; o agendamento precisa de `timestamptz` próprio.
- Mensagens de WhatsApp cobrem OS; faltam textos de lembrete/confirmação de horário.

## C. O que ainda não existe

- Nenhuma tabela de agenda, agendamento, horário de funcionamento ou bloqueio (confirmado por consulta ao banco: zero tabelas com nome de agenda/horário/notificação).
- Status próprios do agendamento (agendado, confirmado, em atendimento, concluído, cancelado, não compareceu).
- Regra de conflito de horário, horário de funcionamento por empresa, bloqueio de dias, reagendamento.
- Visualizações diária/semanal/mensal.
- Lembretes automáticos (exigiriam agendamento no servidor / cron).
- Histórico de faltas e qualquer regra antifalta.
- Sinal/reserva (nenhum gateway de pagamento integrado no projeto).

## D. Riscos

- **Conflito de horário**: duas telas marcando o mesmo horário ao mesmo tempo. Precisa de verificação no banco (lock por organização, como já feito em `criar_convite_com_limite`), não só no frontend.
- **RLS**: se o cliente confirmar por link público, a leitura pública precisa ser por token e limitada a poucos campos, como já é feito no portal — nunca abrir a tabela para `anon`.
- **Grants**: toda tabela nova precisa de `GRANT` explícito, senão o app não enxerga.
- **Fuso horário**: guardar em `timestamptz` e exibir no fuso da empresa, senão o horário "some" uma hora.
- **Duplicidade agendamento x OS**: transformar agendamento em OS deve criar uma OS só e guardar o vínculo, sem renumerar nada.
- **Segmento**: nomes genéricos (item, atendimento, responsável), nunca "carro/oficina" no banco.
- **Downgrade de plano**: dados de agenda devem permanecer, apenas ficando invisíveis (regra já adotada nos outros blocos).

## E. Plano de implementação (etapas)

**Etapa 1 — Base do agendamento**
Objetivo: criar a estrutura mínima e listar/criar agendamentos.
Tabelas: nova `agendamentos` (organization_id, cliente_id, veiculo_id, servico_id, responsavel_id, inicio/fim timestamptz, status, observação, origem). Reaproveita: `set_org_id`, RLS `can_access_org`, clientes, itens, serviços, equipe. Cria: tabela, grants, políticas, status em `src/lib/agenda-status.ts`, tela `/agenda` (lista do dia). Risco: baixo. Migration: sim.

**Etapa 2 — Horário de funcionamento e duração**
Objetivo: definir expediente por empresa e usar a duração do serviço.
Tabelas: nova `agenda_config` (por dia da semana, intervalos, granularidade). Reaproveita: `tempo_estimado_min`, `/configuracoes`. Cria: aba de expediente, cálculo do fim pelo serviço. Risco: baixo. Migration: sim.

**Etapa 3 — Horários disponíveis e anticonflito**
Objetivo: só oferecer horários livres e impedir sobreposição.
Reaproveita: padrão de função no banco com lock por organização. Cria: função `agendar` com verificação de conflito (por responsável e por capacidade) e bloqueios. Risco: concorrência — resolvido no banco. Migration: sim.

**Etapa 4 — Bloqueios e reagendamento**
Objetivo: fechar dias/horários (feriado, almoço, ausência) e mover agendamento.
Tabelas: nova `agenda_bloqueios`. Cria: interface de bloqueio, arrastar/editar horário com revalidação de conflito. Risco: baixo. Migration: sim.

**Etapa 5 — Visualizações e fluxo de status**
Objetivo: dia/semana/mês e mudança de status até concluído/não compareceu.
Reaproveita: `ui/calendar`, padrão de badges de status. Cria: visões e ações de status. Risco: baixo. Migration: não.

**Etapa 6 — Agendamento vira OS**
Objetivo: um clique gera a OS já com cliente, item, serviço e responsável.
Reaproveita: fluxo de criação em `/ordens`, `os-status.ts`. Cria: coluna de vínculo `lancamento_id` no agendamento e ação na interface. Risco: duplicidade — evitada pelo vínculo único. Migration: sim (coluna).

**Etapa 7 — Confirmação, lembrete e link do cliente**
Objetivo: cliente confirma ou cancela pelo link; equipe envia lembrete por WhatsApp.
Reaproveita: `token_publico`, rota pública do portal, `os-mensagens.ts`. Cria: `/confirmar/$token`, textos de lembrete, botão de envio manual. Risco: exposição de dados — resposta pública mínima. Migration: sim (token).

**Etapa 8 — Proteção contra falta (sem gateway)**
Objetivo: reduzir faltas com o que a estrutura já permite.
Cria: contagem de "não compareceu" por cliente, aviso ao agendar cliente reincidente, exigência de confirmação e prazo mínimo para cancelar; sinal/reserva fica registrado apenas como valor combinado e pago manualmente. Risco: baixo. Migration: talvez uma coluna de contagem/aviso.

Paro aqui e aguardo sua aprovação para começar pela Etapa 1.
