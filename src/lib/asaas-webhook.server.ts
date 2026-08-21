/**
 * Processamento dos webhooks do Asaas — SERVER ONLY.
 *
 * Regras:
 * - nada é processado antes da validação do token (feita na rota);
 * - todo evento é registrado uma única vez (idempotência por event_id);
 * - valores e planos NUNCA vêm do navegador: são conferidos com precos.server;
 * - nenhum dado é apagado: cancelamento/estorno só mudam status e histórico.
 */
import { PLANOS_VALIDOS, valorDoPlano } from "@/lib/precos.server";
import type { Plano } from "@/lib/planos";

const CARENCIA_DIAS = 3;

type Json = Record<string, unknown>;

export type ResultadoWebhook = {
  status: number;
  corpo: string;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Campos que nunca precisamos guardar (dados pessoais/financeiros sensíveis). */
const CAMPOS_SENSIVEIS = new Set([
  "creditCard",
  "creditCardToken",
  "creditCardNumber",
  "creditCardHolderInfo",
  "creditCardBrand",
  "holderName",
  "number",
  "ccv",
  "cpfCnpj",
  "postalCode",
  "phone",
  "mobilePhone",
  "email",
  "invoiceUrl",
  "bankSlipUrl",
  "transactionReceiptUrl",
  "encodedImage",
  "payload",
  "pixQrCodeId",
  "authorizationCode",
  "accessToken",
  "apiKey",
]);

/** Remove dados sensíveis antes de armazenar o payload do evento. */
export function sanitizarPayload(valor: unknown, nivel = 0): unknown {
  if (nivel > 6) return null;
  if (Array.isArray(valor)) return valor.slice(0, 50).map((v) => sanitizarPayload(v, nivel + 1));
  if (valor && typeof valor === "object") {
    const saida: Json = {};
    for (const [k, v] of Object.entries(valor as Json)) {
      if (CAMPOS_SENSIVEIS.has(k)) continue;
      saida[k] = sanitizarPayload(v, nivel + 1);
    }
    return saida;
  }
  return valor;
}

function texto(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

function numero(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

function dataIso(v: unknown): string | null {
  const s = texto(v);
  if (!s) return null;
  const d = s.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null;
}

function hoje(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Plano da cobrança: só a partir do externalReference "<org>:<plano>" ou de um
 * campo explícito. Nunca aceita nome de plano livre vindo do payload.
 */
export function planoDoEvento(...refs: Array<string | null>): Plano | null {
  for (const ref of refs) {
    if (!ref) continue;
    for (const parte of ref.split(/[:|;,\s]/)) {
      const p = parte.trim().toLowerCase();
      if ((PLANOS_VALIDOS as string[]).includes(p)) return p as Plano;
    }
  }
  return null;
}

function orgDoExternalReference(ref: string | null): string | null {
  if (!ref) return null;
  const primeiro = ref.split(":")[0]?.trim() ?? "";
  return UUID_RE.test(primeiro) ? primeiro : null;
}

type Admin = Awaited<
  typeof import("@/integrations/supabase/client.server")
>["supabaseAdmin"];

async function admin(): Promise<Admin> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Localiza a organização do evento, sempre validando contra o banco. */
async function localizarOrganizacao(
  db: Admin,
  dados: {
    externalReference: string | null;
    assinaturaId: string | null;
    clienteId: string | null;
  },
): Promise<{ organization_id: string; assinatura: any } | null> {
  const orgRef = orgDoExternalReference(dados.externalReference);
  if (orgRef) {
    const { data: org } = await db
      .from("organizations")
      .select("id")
      .eq("id", orgRef)
      .maybeSingle();
    if (org?.id) {
      const { data: sub } = await db
        .from("subscriptions")
        .select("*")
        .eq("organization_id", org.id)
        .maybeSingle();
      return { organization_id: org.id, assinatura: sub ?? null };
    }
  }

  if (dados.assinaturaId) {
    const { data: sub } = await db
      .from("subscriptions")
      .select("*")
      .eq("provedor_assinatura_id", dados.assinaturaId)
      .maybeSingle();
    if (sub) return { organization_id: sub.organization_id, assinatura: sub };
  }

  if (dados.clienteId) {
    const { data: sub } = await db
      .from("subscriptions")
      .select("*")
      .eq("provedor_cliente_id", dados.clienteId)
      .maybeSingle();
    if (sub) return { organization_id: sub.organization_id, assinatura: sub };
  }

  return null;
}

async function historico(
  db: Admin,
  entrada: {
    organization_id: string;
    acao: string;
    detalhes: string;
    plano_anterior?: string | null;
    plano_novo?: string | null;
    status_anterior?: string | null;
    status_novo?: string | null;
  },
) {
  await db.from("subscription_history").insert({
    organization_id: entrada.organization_id,
    acao: entrada.acao,
    detalhes: entrada.detalhes,
    plano_anterior: (entrada.plano_anterior ?? null) as any,
    plano_novo: (entrada.plano_novo ?? null) as any,
    status_anterior: (entrada.status_anterior ?? null) as any,
    status_novo: (entrada.status_novo ?? null) as any,
  });
}

/* -------------------------------------------------------------------------- */
/* Handlers por evento                                                        */
/* -------------------------------------------------------------------------- */

async function pagamentoConfirmado(
  db: Admin,
  org: string,
  assinatura: any,
  pgto: Json,
) {
  const cobrancaId = texto(pgto["id"]);
  if (!cobrancaId) throw new Error("cobranca_sem_id");

  const plano = planoDoEvento(texto(pgto["externalReference"]));
  if (!plano) throw new Error("plano_nao_identificado");

  const esperado = valorDoPlano(plano);
  const recebido = numero(pgto["value"]);
  if (recebido === null || Math.abs(recebido - esperado) > 0.01) {
    throw new Error("valor_divergente_do_plano");
  }

  const pagoEm = dataIso(pgto["paymentDate"]) ?? dataIso(pgto["confirmedDate"]) ?? hoje();
  const vencimento = dataIso(pgto["dueDate"]);
  const assinaturaId = texto(pgto["subscription"]);
  const metodo = texto(pgto["billingType"]);

  // UNIQUE(provedor_pagamento_id) impede receita duplicada.
  const { error: erroPag } = await db.from("assinatura_pagamentos").insert({
    organization_id: org,
    valor: esperado,
    data_pagamento: pagoEm,
    competencia: `${pagoEm.slice(0, 7)}-01`,
    plano,
    forma: metodo ?? "CREDIT_CARD",
    observacao: "Pagamento confirmado pelo Asaas",
    provedor_pagamento_id: cobrancaId,
    status: "confirmado",
  });
  if (erroPag && !String(erroPag.message).includes("duplicate key")) throw erroPag;

  // Próxima cobrança: sempre data absoluta informada pelo Asaas.
  let proxima: string | null = null;
  if (assinaturaId) {
    try {
      const { asaasGet } = await import("@/lib/asaas.server");
      const s = await asaasGet<Json>(`/subscriptions/${assinaturaId}`);
      proxima = dataIso(s?.["nextDueDate"]);
    } catch {
      proxima = null;
    }
  }

  const statusAnterior = assinatura?.status ?? null;
  const planoAnterior = assinatura?.plano ?? null;

  const patch: Json = {
    provedor: "asaas",
    plano,
    status: "ativa",
    valor_mensal: esperado,
    status_pagamento: "confirmado",
    ultimo_pagamento_em: pagoEm,
    cancelada_em: null,
  };
  if (metodo) patch["metodo_pagamento"] = metodo;
  if (assinaturaId) patch["provedor_assinatura_id"] = assinaturaId;
  if (vencimento) patch["data_vencimento"] = vencimento;
  if (proxima) patch["proxima_cobranca"] = proxima;
  if (!assinatura || statusAnterior !== "ativa") patch["data_inicio"] = pagoEm;

  if (assinatura) {
    await db.from("subscriptions").update(patch as any).eq("id", assinatura.id);
  } else {
    await db.from("subscriptions").insert({ organization_id: org, ...patch } as any as never);
  }

  await historico(db, {
    organization_id: org,
    acao: "pagamento_confirmado",
    detalhes: `Pagamento confirmado no Asaas (${cobrancaId}).`,
    plano_anterior: planoAnterior,
    plano_novo: plano,
    status_anterior: statusAnterior,
    status_novo: "ativa",
  });
}

async function pagamentoVencido(db: Admin, org: string, assinatura: any, pgto: Json) {
  const vencimento = dataIso(pgto["dueDate"]);
  const patch: Json = { status_pagamento: "vencido" };
  if (vencimento) patch["data_vencimento"] = vencimento;

  if (assinatura) await db.from("subscriptions").update(patch as any).eq("id", assinatura.id);

  await historico(db, {
    organization_id: org,
    acao: "pagamento_vencido",
    detalhes: `Pagamento vencido no Asaas. Carência de ${CARENCIA_DIAS} dias antes da suspensão.`,
    plano_anterior: assinatura?.plano ?? null,
    plano_novo: assinatura?.plano ?? null,
    status_anterior: assinatura?.status ?? null,
    status_novo: assinatura?.status ?? null,
  });

  // Se a carência já estourou (evento atrasado), aplica imediatamente.
  await db.rpc("sincronizar_vencimento_assinatura", { _org: org });
}

async function pagamentoExcluido(db: Admin, org: string, assinatura: any, pgto: Json) {
  const cobrancaId = texto(pgto["id"]);
  if (cobrancaId) {
    await db
      .from("assinatura_pagamentos")
      .update({ status: "cancelado", observacao: "Cobrança excluída no Asaas" })
      .eq("provedor_pagamento_id", cobrancaId);
  }
  if (assinatura && assinatura.status_pagamento === "vencido") {
    await db
      .from("subscriptions")
      .update({ status_pagamento: "pendente" })
      .eq("id", assinatura.id);
  }
  await historico(db, {
    organization_id: org,
    acao: "pagamento_excluido",
    detalhes: `Cobrança excluída no Asaas${cobrancaId ? ` (${cobrancaId})` : ""}. Nenhum dado removido.`,
    plano_anterior: assinatura?.plano ?? null,
    plano_novo: assinatura?.plano ?? null,
    status_anterior: assinatura?.status ?? null,
    status_novo: assinatura?.status ?? null,
  });
}

async function pagamentoEstornado(db: Admin, org: string, assinatura: any, pgto: Json) {
  const cobrancaId = texto(pgto["id"]);
  if (cobrancaId) {
    // A linha permanece: apenas marcada como estornada.
    await db
      .from("assinatura_pagamentos")
      .update({ status: "estornado", observacao: "Pagamento estornado no Asaas" })
      .eq("provedor_pagamento_id", cobrancaId);
  }

  // Só marca como pendente se não houver outro pagamento confirmado cobrindo o período.
  const { data: validos } = await db
    .from("assinatura_pagamentos")
    .select("id, data_pagamento")
    .eq("organization_id", org)
    .eq("status", "confirmado")
    .order("data_pagamento", { ascending: false })
    .limit(1);

  if (assinatura && (!validos || validos.length === 0)) {
    await db
      .from("subscriptions")
      .update({ status_pagamento: "estornado" })
      .eq("id", assinatura.id);
  }

  await historico(db, {
    organization_id: org,
    acao: "pagamento_estornado",
    detalhes: `Pagamento estornado no Asaas${cobrancaId ? ` (${cobrancaId})` : ""}.`,
    plano_anterior: assinatura?.plano ?? null,
    plano_novo: assinatura?.plano ?? null,
    status_anterior: assinatura?.status ?? null,
    status_novo: assinatura?.status ?? null,
  });
}

async function assinaturaSincronizar(
  db: Admin,
  org: string,
  assinatura: any,
  ass: Json,
  encerrar: boolean,
  evento: string,
) {
  const assinaturaId = texto(ass["id"]);
  const patch: Json = { provedor: "asaas" };
  if (assinaturaId) patch["provedor_assinatura_id"] = assinaturaId;
  const proxima = dataIso(ass["nextDueDate"]);
  if (proxima && !encerrar) patch["proxima_cobranca"] = proxima;

  let statusNovo = assinatura?.status ?? null;
  if (encerrar && assinatura && assinatura.status !== "cancelada") {
    patch["status"] = "cancelada";
    patch["cancelada_em"] = new Date().toISOString();
    statusNovo = "cancelada";
  }

  if (assinatura) await db.from("subscriptions").update(patch as any).eq("id", assinatura.id);

  await historico(db, {
    organization_id: org,
    acao: encerrar ? "assinatura_encerrada" : "assinatura_sincronizada",
    detalhes: `Evento ${evento} recebido do Asaas. Nenhum dado da empresa foi removido.`,
    plano_anterior: assinatura?.plano ?? null,
    plano_novo: assinatura?.plano ?? null,
    status_anterior: assinatura?.status ?? null,
    status_novo: statusNovo,
  });
}

/* -------------------------------------------------------------------------- */
/* Entrada                                                                    */
/* -------------------------------------------------------------------------- */

const EVENTOS_PAGAMENTO = new Set([
  "PAYMENT_CONFIRMED",
  "PAYMENT_RECEIVED",
  "PAYMENT_OVERDUE",
  "PAYMENT_DELETED",
  "PAYMENT_REFUNDED",
]);

const EVENTOS_ASSINATURA = new Set([
  "SUBSCRIPTION_CREATED",
  "SUBSCRIPTION_UPDATED",
  "SUBSCRIPTION_INACTIVATED",
  "SUBSCRIPTION_DELETED",
]);

/**
 * Processa um webhook já autenticado. Sempre grava o evento primeiro
 * (idempotência) e só então executa as mutações.
 */
export async function processarWebhookAsaas(bruto: unknown): Promise<ResultadoWebhook> {
  const corpo = (bruto ?? {}) as Json;
  const evento = texto(corpo["event"]);
  const eventId = texto(corpo["id"]) ?? (evento ? `${evento}:${Date.now()}` : null);
  if (!evento || !eventId) return { status: 400, corpo: "evento invalido" };

  const db = await admin();

  const { error: erroInsercao } = await db.from("asaas_webhook_eventos").insert({
    event_id: eventId,
    evento,
    payload: sanitizarPayload(corpo) as any,
  });

  if (erroInsercao) {
    // Índice único em event_id → evento repetido, não reprocessa.
    if (String(erroInsercao.code) === "23505") {
      return { status: 200, corpo: "evento ja processado" };
    }
    return { status: 500, corpo: "falha ao registrar evento" };
  }

  const finalizar = async (erro: string | null) => {
    await db
      .from("asaas_webhook_eventos")
      .update({ processado_em: new Date().toISOString(), erro })
      .eq("event_id", eventId);
  };

  try {
    if (!EVENTOS_PAGAMENTO.has(evento) && !EVENTOS_ASSINATURA.has(evento)) {
      await finalizar(null);
      return { status: 200, corpo: "evento ignorado" };
    }

    const pgto = (corpo["payment"] ?? {}) as Json;
    const ass = (corpo["subscription"] ?? {}) as Json;
    const ehPagamento = EVENTOS_PAGAMENTO.has(evento);
    const alvo = ehPagamento ? pgto : ass;

    const local = await localizarOrganizacao(db, {
      externalReference: texto(alvo["externalReference"]),
      assinaturaId: ehPagamento ? texto(pgto["subscription"]) : texto(ass["id"]),
      clienteId: texto(alvo["customer"]),
    });

    if (!local) {
      await finalizar("organizacao_nao_localizada");
      return { status: 200, corpo: "ok" };
    }

    const { organization_id: org, assinatura } = local;

    switch (evento) {
      case "PAYMENT_CONFIRMED":
      case "PAYMENT_RECEIVED":
        await pagamentoConfirmado(db, org, assinatura, pgto);
        break;
      case "PAYMENT_OVERDUE":
        await pagamentoVencido(db, org, assinatura, pgto);
        break;
      case "PAYMENT_DELETED":
        await pagamentoExcluido(db, org, assinatura, pgto);
        break;
      case "PAYMENT_REFUNDED":
        await pagamentoEstornado(db, org, assinatura, pgto);
        break;
      case "SUBSCRIPTION_CREATED":
      case "SUBSCRIPTION_UPDATED":
        await assinaturaSincronizar(db, org, assinatura, ass, false, evento);
        break;
      case "SUBSCRIPTION_INACTIVATED":
      case "SUBSCRIPTION_DELETED":
        await assinaturaSincronizar(db, org, assinatura, ass, true, evento);
        break;
    }

    await finalizar(null);
    return { status: 200, corpo: "ok" };
  } catch (e) {
    const motivo = e instanceof Error ? e.message.slice(0, 200) : "erro_desconhecido";
    await finalizar(motivo);
    // 200: evento já registrado com o motivo; reenvio não corrigiria o problema.
    return { status: 200, corpo: "ok" };
  }
}
