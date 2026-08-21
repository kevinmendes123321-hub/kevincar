import { createServerFn } from "@tanstack/react-start";

import {
  camposPublicosAgenda,
  parseRespostaAgenda,
  parseTokenAgenda,
  type AgendaPublica,
} from "@/lib/agenda-portal.server";

export const consultarAgendamento = createServerFn({ method: "POST" })
  .inputValidator(parseTokenAgenda)
  .handler(async ({ data }): Promise<AgendaPublica | null> => {
    const { consumirTentativa, RATE_LIMIT_MSG } = await import("@/lib/rate-limit.server");
    if (!(await consumirTentativa("portal-agenda", { minuto: 20, hora: 120 }))) {
      throw new Error(RATE_LIMIT_MSG);
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: ag } = await supabaseAdmin
      .from("agendamentos")
      .select(camposPublicosAgenda)
      .eq("token_publico", data.token)
      .maybeSingle();

    if (!ag) return null;

    // O portal do cliente é recurso de plano: sem ele, o link deixa de responder.
    const { orgTemRecurso } = await import("@/lib/plano.server");
    if (!(await orgTemRecurso(supabaseAdmin as never, "portal_cliente", ag.organization_id))) {
      return null;
    }

    const [{ data: org }, { data: config }] = await Promise.all([
      supabaseAdmin
        .from("organizations")
        .select("nome, telefone")
        .eq("id", ag.organization_id)
        .maybeSingle(),
      supabaseAdmin
        .from("agenda_config")
        .select("cancelamento_limite_horas")
        .eq("organization_id", ag.organization_id)
        .maybeSingle(),
    ]);

    let cliente: string | null = null;
    if (ag.cliente_id) {
      const { data: c } = await supabaseAdmin
        .from("clientes")
        .select("nome")
        .eq("id", ag.cliente_id)
        .maybeSingle();
      cliente = c?.nome ?? null;
    }

    let servico: string | null = null;
    if (ag.servico_id) {
      const { data: s } = await supabaseAdmin
        .from("servicos_catalogo")
        .select("nome")
        .eq("id", ag.servico_id)
        .maybeSingle();
      servico = s?.nome ?? null;
    }

    let item: string | null = null;
    if (ag.veiculo_id) {
      const { data: v } = await supabaseAdmin
        .from("veiculos")
        .select("nome_item, marca, modelo, placa")
        .eq("id", ag.veiculo_id)
        .maybeSingle();
      if (v) {
        item =
          v.nome_item ||
          [v.marca, v.modelo].filter(Boolean).join(" ") ||
          v.placa ||
          null;
      }
    }

    const limite = Number(config?.cancelamento_limite_horas ?? 0);
    const dentroDoPrazo =
      limite <= 0 ||
      new Date(ag.inicio).getTime() - limite * 3_600_000 > Date.now();

    return {
      empresa: org?.nome ?? "Empresa",
      telefone_empresa: org?.telefone ?? null,
      cliente,
      titulo: ag.titulo || servico || "Atendimento agendado",
      servico,
      item,
      inicio: ag.inicio,
      fim: ag.fim,
      status: ag.status,
      observacao: ag.observacao,
      sinal_solicitado: Boolean(ag.sinal_solicitado),
      sinal_valor: Number(ag.sinal_valor ?? 0),
      sinal_status: String(ag.sinal_status ?? "pendente"),
      pode_confirmar: ag.status === "agendado",
      pode_cancelar: ["agendado", "confirmado"].includes(ag.status) && dentroDoPrazo,
      limite_cancelamento_horas: limite,
    };
  });

export const responderAgendamento = createServerFn({ method: "POST" })
  .inputValidator(parseRespostaAgenda)
  .handler(async ({ data }) => {
    const { consumirTentativa, RATE_LIMIT_MSG } = await import("@/lib/rate-limit.server");
    if (!(await consumirTentativa(`agenda-resposta|${data.token}`, { minuto: 5, hora: 20 }))) {
      throw new Error(RATE_LIMIT_MSG);
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Toda a validação (link, status e prazo) acontece dentro do banco.
    const { data: resultado, error } = await supabaseAdmin.rpc("responder_agendamento_publico", {
      _token: data.token,
      _acao: data.acao,
    });

    if (error) throw new Error(error.message.replace(/^.*?:\s*/, ""));
    return { status: String(resultado ?? "") };
  });
