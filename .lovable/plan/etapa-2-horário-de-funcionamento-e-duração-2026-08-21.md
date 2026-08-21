# Etapa 2 — Horário de funcionamento e duração

Verificado agora: a coluna `servicos_catalogo.tempo_estimado_min` existe no banco, mas **não** é editável na tela `/servicos` (o formulário só tem nome, categoria, valor, descrição e ativo) e nem é lida por `useServicosCatalogo` — por isso o preenchimento automático de duração que a Etapa 1 já tenta fazer em `/agenda` nunca encontra valor. Não existe nenhuma tabela de expediente no banco.

A Etapa 1 (`/agenda`, `src/lib/agenda.ts`, `src/lib/agenda-status.ts`) fica intacta; só serão acrescentadas a leitura do expediente e a validação.

## 1. Expediente por empresa (banco)

Uma migration, uma tabela nova:

`public.expediente` — um registro por período de atendimento:
- `id`, `organization_id` (preenchido pelo gatilho `set_org_id`)
- `dia_semana` (0 = domingo … 6 = sábado)
- `inicio time`, `fim time` (hora local da empresa, nunca `timestamptz`)
- `ativo boolean`
- checagem de integridade: `fim > inicio` e `dia_semana` entre 0 e 6

Vários registros no mesmo dia = vários períodos (manhã/tarde), então o intervalo do almoço é simplesmente a lacuna entre dois períodos. Dia sem nenhum período ativo = fechado.

Segurança igual às demais tabelas: `GRANT` explícito para `authenticated` e `service_role`, RLS ligada e políticas usando `can_access_org(organization_id)` mais o gate de plano `org_tem_recurso('agenda', organization_id)`, exatamente como já é feito em `agendamentos`. Nenhuma política de outra tabela é alterada.

## 2. Configurações — seção "Horário de funcionamento"

Nova seção dentro de `/configuracoes`, no mesmo padrão visual dos outros cards (sem tela separada):

- um card por dia da semana, um abaixo do outro (ótimo no celular, sem tabela larga);
- switch aberto/fechado por dia;
- dentro do dia, linhas compactas de "das __ às __" com botão para adicionar um segundo período (intervalo) e remover;
- padrão sugerido ao abrir pela primeira vez: seg–sex 08:00–12:00 e 14:00–18:00, sábado 08:00–12:00, domingo fechado — apenas como sugestão preenchida na tela, gravada só quando a pessoa salvar;
- botão "Salvar horários" que grava todos os dias de uma vez.

## 3. Duração estimada do serviço

- Em `/servicos`, novo campo "Duração estimada (min)" no formulário (opcional, em minutos), gravando em `tempo_estimado_min`. Preço, nome e demais regras não mudam. A duração aparece também na lista.
- `useServicosCatalogo` passa a trazer `tempo_estimado_min`.
- Em `/agenda`, ao escolher o serviço a duração é preenchida automaticamente e o horário final é calculado (14:00 + 60 min = 15:00). Se o serviço não tiver duração cadastrada, a duração continua editável manualmente e mantém o valor que já estiver no formulário (hoje 60 min) — sem criar nenhuma regra global nova.
- O horário final calculado passa a ser exibido no formulário ("termina às 15:00").

## 4. Validação de expediente

Ao criar ou editar um agendamento:

- se o dia estiver fechado, ou se o intervalo início–fim não couber inteiro dentro de um dos períodos do dia, a tela mostra o aviso e **não deixa salvar**, com mensagem clara ("Sexta atende das 08:00 às 12:00 e das 14:00 às 18:00");
- se a empresa ainda não configurou nenhum expediente, nada é bloqueado (evita travar quem acabou de instalar), com um aviso discreto sugerindo configurar;
- conflito entre agendamentos continua fora desta etapa.

## 5. Detalhes técnicos

- Migration: `create table public.expediente` + grants + RLS + políticas + trigger `set_org_id`.
- Novos arquivos: `src/lib/expediente.ts` (tipos, padrão sugerido, hook de leitura e função pura `dentroDoExpediente(dia, hora, duracao, periodos)`), `src/components/expediente-card.tsx` (seção de configuração).
- Alterados: `src/routes/configuracoes.tsx` (nova seção), `src/routes/servicos.tsx` (campo de duração), `src/lib/servicos-catalogo.ts` (select com `tempo_estimado_min`), `src/routes/agenda.tsx` (fim calculado, aviso e bloqueio fora do expediente).
- Leitura e escrita do expediente pelo cliente via Supabase, protegidas pela RLS — mesmo padrão já usado em `agendamentos`.

## 6. Como testar

1. Configurar seg–sáb com intervalo e domingo fechado; recarregar e conferir que ficou salvo.
2. Cadastrar um serviço com 90 min; em `/agenda` escolher esse serviço e conferir duração e horário final automáticos.
3. Tentar marcar às 12:30 num dia com intervalo → bloqueado com mensagem.
4. Tentar marcar no domingo → bloqueado.
5. Marcar às 09:00 com 60 min → salva normalmente.
6. Entrar com outra empresa e conferir que o expediente é independente.

## Fica para a Etapa 3

Conflito entre agendamentos (dois no mesmo horário/responsável), feriados e bloqueios, ausência de funcionário, lembretes, WhatsApp, confirmação pública e conversão em OS.
