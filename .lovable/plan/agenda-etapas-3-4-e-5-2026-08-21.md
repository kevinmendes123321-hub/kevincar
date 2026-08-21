# Agenda — Etapas 3, 4 e 5

Reaproveita tudo que já existe (Etapa 1: tabela `agendamentos`, `/agenda`, `agenda-status.ts`; Etapa 2: `expediente` + duração do serviço). Nada fora da Agenda é alterado.

## Etapa 3 — Horários disponíveis e anticonflito

- Geração de horários livres no formulário: a lista de horários passa a ser calculada a partir do expediente do dia, em passos de 15 min, descontando agendamentos existentes do responsável (ou da empresa quando não há responsável), bloqueios e a duração do serviço. Continua sendo possível digitar um horário manual, mas ele é validado.
- Sobreposição real de intervalos (`inicio < fim_outro` e `fim > inicio_outro`), não só igualdade. Encaixes consecutivos (14:00–15:00 + 15:00–16:00) continuam válidos.
- Status `cancelado`, `nao_compareceu` e `concluido` não bloqueiam horário (usa `STATUS_OCUPA_AGENDA`, que já existe).
- Proteção no banco: função `agendar_horario(...)` (SECURITY DEFINER) que faz `pg_advisory_xact_lock` por organização + responsável, revalida expediente, bloqueios e conflitos e só então insere/atualiza. Serve tanto para criar quanto para reagendar (mesmo ID). Mensagem amigável quando o horário foi tomado: "Este horário acabou de ficar indisponível. Escolha outro horário."
- Mantém `organization_id`, RLS, `can_access_org()`, `org_tem_recurso('agenda', ...)` e grants no mesmo padrão das demais tabelas.

## Etapa 4 — Bloqueios e reagendamento

- Nova tabela `public.agenda_bloqueios`: organização, responsável (opcional = todos), `inicio`/`fim` em `timestamptz`, motivo, descrição, criado_por, `created_at`. RLS e grants idênticos ao restante da Agenda.
- Ação "Bloquear horário" na Agenda: data, hora inicial, hora final, responsável ou "Todos", motivo (feriado, almoço, reunião, ausência, férias, manutenção, indisponível, outro).
- Bloqueios aparecem na visão do dia como faixas destacadas, e impedem novos agendamentos naquele período.
- Se já existem agendamentos dentro do período do bloqueio, o sistema avisa quantos são e pede confirmação explícita; nenhum agendamento é cancelado automaticamente.
- Reagendar: botão no próprio agendamento abre o formulário com data/hora, revalida expediente, bloqueios e conflitos e atualiza o mesmo registro (sem excluir/recriar). Sem drag-and-drop.

## Etapa 5 — Dia / Semana / Mês + status

- Seletor Dia | Semana | Mês no topo, com a escolha lembrada em `lerPreferencia/gravarPreferencia`.
- Dia: lista cronológica atual, com bloqueios intercalados.
- Semana: 7 dias empilhados (mobile) / colunas leves (desktop), cada dia com seus cards compactos.
- Mês: calendário com marcador nos dias que têm agendamentos; ao tocar num dia abre a visão do dia.
- Status: badges já centralizados em `agenda-status.ts`; adiciono lá o mapa de transições permitidas.
- Ações rápidas por estado: Agendado → Confirmar / Reagendar / Cancelar; Confirmado → Iniciar / Reagendar / Cancelar / Não compareceu; Em atendimento → Concluir; Concluído/Cancelado/Não compareceu → sem transição (histórico preservado).
- Mobile: cards compactos com horário em destaque, cliente, serviço, item, responsável e status; ações em menu compacto; sem overflow horizontal.

## Detalhes técnicos

- Migration única: tabela `agenda_bloqueios` (+ índices por org/período, trigger `set_org_id`, RLS/GRANTs) e funções `agenda_horario_livre(...)` e `agendar_horario(...)` com advisory lock, no padrão de `reconciliar_estoque_os`.
- Arquivos: `src/lib/agenda.ts` (hooks de semana/mês, bloqueios, cálculo de slots), `src/lib/agenda-status.ts` (transições), novo `src/lib/agenda-conflitos.ts`, `src/routes/agenda.tsx` (modos de visualização, diálogo de bloqueio, reagendamento) e componentes de card/calendário em `src/components/agenda/`.
- Escopo fechado: nada de conversão em OS, link público, lembretes, WhatsApp, sinal ou antifalta (Etapas 6–8).
