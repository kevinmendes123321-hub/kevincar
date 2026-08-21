# Agenda — Etapas 6, 7 e 8

Fecha o Sistema de Agendamento: virar OS, link público de confirmação e proteção contra faltas. Reaproveita o que já existe (OS em `/ordens`, portal `/acompanhar/$token`, mensagens de WhatsApp, rate limit, expediente).

## Etapa 6 — Agendamento vira Ordem de Serviço

- Nova ação no card do agendamento: **Criar ordem de serviço**, que já leva cliente, item/veículo, serviço (como item de serviço com o valor padrão do catálogo), responsável e observação.
- A OS gerada é uma OS comum: mesma tabela, mesma numeração automática, mesmos status de `os-status.ts`, mesmas validações e regras financeiras. Nasce em orçamento/em serviço conforme o padrão atual do sistema.
- **Uma OS por agendamento**: o agendamento guarda o vínculo com a OS e o banco impede um segundo vínculo (índice único + criação dentro de uma rotina com trava). Clique duplo ou duas abas resultam em uma única OS.
- Quando já existe OS, a ação vira **Ver OS #123** e leva direto para a ordem em `/ordens`.
- Status dos dois ficam independentes: concluir a agenda não conclui a OS e vice-versa.

## Etapa 7 — Confirmação, lembrete e WhatsApp

- Cada agendamento ganha um token público imprevisível e a rota pública **`/confirmar/$token`**, sem login, com layout pensado primeiro para celular: nome da empresa, data, horário, serviço, item quando existir, situação e dois botões.
- A página mostra só esses campos. Nada de valores, IDs, equipe, outros clientes ou dados da organização.
- **Confirmar horário**: leva de "agendado" para "confirmado"; depois disso a tela mostra "Horário confirmado".
- **Cancelar**: pede confirmação, respeita o prazo mínimo configurado (Etapa 8), marca "cancelado" registrando que foi o cliente. O agendamento nunca é apagado.
- Toda a validação (situação atual permitida, prazo, token) acontece no servidor/banco — manipular a requisição não muda nada.
- **WhatsApp**: novas mensagens de agenda reaproveitando o padrão atual (confirmação, lembrete e reagendamento), com botão que abre o WhatsApp com o texto e o link prontos. Envio continua manual, sem API paga.
- **Lembretes**: o agendamento guarda se o lembrete já foi enviado e quando; a agenda destaca quem precisa de lembrete hoje/amanhã. Envio automático fica documentado como etapa futura (nenhum serviço externo será criado agora).

## Etapa 8 — Proteção contra faltas

- **Histórico de faltas** calculado direto dos agendamentos com situação "não compareceu" — sem contador manual. Ao escolher o cliente no formulário aparece um aviso discreto: "⚠ Este cliente possui 2 não comparecimentos anteriores." Nada é bloqueado.
- **Configurações da Agenda** em `/configuracoes`, logo abaixo do Horário de funcionamento, tudo por empresa:
  - Exigir confirmação do cliente (liga/desliga);
  - Antecedência mínima para agendar (0, 1, 2, 6, 12, 24 horas);
  - Prazo para o cliente cancelar pelo link (sem restrição, 2, 6, 12, 24 horas);
  - Sinal: pedir sinal por padrão e valor sugerido.
- Antecedência mínima vale para novos agendamentos e alterações de horário; agendamentos antigos não quebram ao mudar a configuração.
- **Sinal**: controle apenas administrativo no agendamento — solicitado, valor e situação (pendente / pago / dispensado), marcado manualmente pela equipe. Nada é lançado no financeiro; integração com pagamento fica para etapa futura.

## Segurança

- Token gerado pelo banco, imprevisível, um por agendamento; um token nunca alcança outro registro nem outra empresa.
- A página pública não consulta a tabela diretamente: usa funções de servidor que devolvem apenas os campos liberados.
- Confirmação e cancelamento validados no banco (situação permitida, prazo, token válido), com o mesmo rate limit já usado no projeto.
- Token inexistente ou inválido devolve sempre a mesma resposta neutra, sem revelar se existe.
- RLS permanece ativa e nenhuma política existente será afrouxada; a empresa do agendamento nunca vem do cliente público.

## Detalhes técnicos

- Migrations: colunas em `agendamentos` (`lancamento_id`, `token_publico`, `confirmado_em`, `cancelado_por`, `cancelado_em`, `lembrete_enviado_em`, `sinal_solicitado`, `sinal_valor`, `sinal_status`); índice único parcial em `lancamento_id`; nova tabela `agenda_config` (`exigir_confirmacao`, `antecedencia_min_horas`, `cancelamento_limite_horas`, `sinal_padrao`, `sinal_valor_padrao`) com GRANTs, RLS por `can_access_org` e gatilhos `set_org_id`/`set_updated_at`.
- RPCs `SECURITY DEFINER` (execução só para usuários conectados): `criar_os_do_agendamento(_agendamento_id)` com `pg_advisory_xact_lock` + verificação do vínculo dentro da transação; ajuste em `agendar_horario` para aplicar antecedência mínima e status inicial conforme "exigir confirmação".
- Rotinas públicas em `src/lib/agenda-portal.functions.ts` / `agenda-portal.server.ts` (espelhando `portal.functions.ts`): `consultarAgendamento` e `responderAgendamento`, usando o cliente administrativo dentro do handler, validação Zod do token e `consumirTentativa`.
- Arquivos alterados/criados: `src/routes/agenda.tsx`, `src/routes/confirmar.$token.tsx` (novo), `src/lib/agenda.ts`, `src/lib/agenda-status.ts`, `src/lib/agenda-mensagens.ts` (novo), `src/lib/agenda-config.ts` (novo), `src/components/agenda-config-card.tsx` (novo), `src/routes/configuracoes.tsx`.

## Testes antes de entregar

Criar OS a partir do agendamento e conferir os dados reaproveitados; tentar gerar a segunda OS; abrir a OS vinculada; abrir link válido e link inválido; confirmar e cancelar dentro e fora do prazo; conferir a mensagem de WhatsApp; aviso de faltas; exigir confirmação ligado/desligado; antecedência mínima; isolamento entre duas empresas; e a página pública no tamanho de celular.
