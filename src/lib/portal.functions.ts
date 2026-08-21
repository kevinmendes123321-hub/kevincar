import { createServerFn } from "@tanstack/react-start";

import {
  STATUS_DECIDIVEIS,
  camposPublicosOS,
  parseDecisao,
  parseTokenOS,
  type FotoPublica,
  type OSPublica,
} from "@/lib/portal.server";

const VALIDADE_URL_SEGUNDOS = 300;

export const consultarOS = createServerFn({ method: "POST" })
  .inputValidator(parseTokenOS)
  .handler(async ({ data }): Promise<OSPublica | null> => {
    const { consumirTentativa, RATE_LIMIT_MSG } = await import("@/lib/rate-limit.server");
    if (!(await consumirTentativa("portal-os", { minuto: 20, hora: 120 }))) {
      throw new Error(RATE_LIMIT_MSG);
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: os } = await supabaseAdmin
      .from("lancamentos")
      .select(camposPublicosOS)
      .eq("token_publico", data.token)
      .maybeSingle();

    if (!os || os.link_ativo === false) return null;

    // O portal público é recurso de plano: sem ele, o link deixa de responder.
    const { orgTemRecurso } = await import("@/lib/plano.server");
    if (!(await orgTemRecurso(supabaseAdmin as any, "portal_cliente", os.organization_id))) {
      return null;
    }


    const [{ data: linhas }, { data: org }, { data: anexos }] = await Promise.all([
      supabaseAdmin
        .from("lancamento_itens")
        .select("nome, tipo, quantidade, valor")
        .eq("lancamento_id", os.id)
        .order("created_at"),
      supabaseAdmin.from("organizations").select("nome").eq("id", os.organization_id).maybeSingle(),
      supabaseAdmin
        .from("os_anexos")
        .select("id, storage_path, legenda, etapa")
        .eq("lancamento_id", os.id)
        .eq("visivel_cliente", true)
        .eq("tipo_midia", "imagem")
        .order("created_at"),
    ]);

    let cliente: string | null = null;
    if (os.cliente_id) {
      const { data: c } = await supabaseAdmin
        .from("clientes")
        .select("nome")
        .eq("id", os.cliente_id)
        .maybeSingle();
      cliente = c?.nome ?? null;
    }

    const fotos: FotoPublica[] = [];
    for (const a of anexos ?? []) {
      const { data: signed } = await supabaseAdmin.storage
        .from("emergencia")
        .createSignedUrl(a.storage_path, VALIDADE_URL_SEGUNDOS);
      if (signed?.signedUrl) {
        fotos.push({
          id: a.id,
          url: signed.signedUrl,
          legenda: a.legenda,
          etapa: a.etapa,
        });
      }
    }

    const scanner = Number(os.valor_scanner ?? 0);

    return {
      empresa: org?.nome ?? "Oficina",
      numero: os.numero,
      data: os.data,
      status: os.status,
      cliente,
      item: os.veiculo,
      placa: os.placa,
      itens: (linhas ?? []).map((i) => ({
        nome: i.nome,
        tipo: String(i.tipo ?? "servico"),
        quantidade: Number(i.quantidade ?? 1),
        valor: Number(i.valor),
      })),
      scanner,
      desconto: Number(os.desconto ?? 0),
      total: Number(os.valor) + scanner,
      aprovacao_status: os.aprovacao_status,
      aprovacao_em: os.aprovacao_em,
      aprovacao_motivo: os.aprovacao_motivo,
      pode_decidir: !os.aprovacao_status && STATUS_DECIDIVEIS.includes(os.status),
      fotos,
    };
  });

export const decidirOrcamento = createServerFn({ method: "POST" })
  .inputValidator(parseDecisao)
  .handler(async ({ data }) => {
    const { consumirTentativa, RATE_LIMIT_MSG } = await import("@/lib/rate-limit.server");
    if (!(await consumirTentativa(`portal-decisao|${data.token}`, { minuto: 5, hora: 20 }))) {
      throw new Error(RATE_LIMIT_MSG);
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: os } = await supabaseAdmin
      .from("lancamentos")
      .select("id, status, aprovacao_status, link_ativo")
      .eq("token_publico", data.token)
      .maybeSingle();

    if (!os || os.link_ativo === false) throw new Error("Link inválido.");
    if (os.aprovacao_status) throw new Error("Este orçamento já foi respondido.");
    if (!STATUS_DECIDIVEIS.includes(os.status)) {
      throw new Error("Este orçamento não está aguardando resposta.");
    }

    const { error } = await supabaseAdmin
      .from("lancamentos")
      .update({
        status: data.decisao,
        aprovacao_status: data.decisao,
        aprovacao_em: new Date().toISOString(),
        aprovacao_motivo: data.decisao === "recusado" ? (data.motivo ?? null) : null,
      })
      .eq("id", os.id)
      .is("aprovacao_status", null);

    if (error) throw new Error("Não foi possível registrar sua resposta.");
    return { ok: true };
  });
