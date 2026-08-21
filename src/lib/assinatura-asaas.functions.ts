import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PLANOS_VALIDOS } from "@/lib/precos.server";
import type { Plano } from "@/lib/planos";

type Ctx = { supabase: any; userId: string; claims: Record<string, unknown> };

function parsePlano(entrada: unknown): { plano: Plano } {
  const plano = (entrada as { plano?: unknown } | null)?.plano;
  if (typeof plano !== "string" || !(PLANOS_VALIDOS as string[]).includes(plano)) {
    throw new Error("Plano inválido.");
  }
  return { plano: plano as Plano };
}

/**
 * Organização SEMPRE pela sessão do usuário — nunca por id vindo do frontend.
 * Só o proprietário pode contratar/alterar a assinatura.
 */
async function organizacaoDoDono(ctx: Ctx) {
  const { data: membro } = await ctx.supabase
    .from("organization_members")
    .select("organization_id, role, ativo")
    .eq("user_id", ctx.userId)
    .maybeSingle();

  if (!membro?.organization_id) throw new Error("Usuário sem empresa ativa.");
  if (membro.role !== "owner") {
    throw new Error("Somente o proprietário pode contratar a assinatura.");
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: org } = await supabaseAdmin
    .from("organizations")
    .select("id, nome, responsavel, email, telefone, cnpj_digitos, cpf_digitos")
    .eq("id", membro.organization_id)
    .maybeSingle();
  if (!org) throw new Error("Empresa não encontrada.");

  const { data: assinatura } = await supabaseAdmin
    .from("subscriptions")
    .select("id, plano, status, provedor, provedor_cliente_id, provedor_assinatura_id")
    .eq("organization_id", membro.organization_id)
    .maybeSingle();

  return { org: org as any, assinatura: (assinatura as any) ?? null, supabaseAdmin };
}

/** Origem da própria requisição (nunca uma URL enviada pelo navegador). */
function origemDaRequisicao() {
  const url = new URL(getRequest().url);
  return `${url.protocol}//${url.host}`;
}

/**
 * Gera o checkout hospedado recorrente do Asaas e devolve apenas a URL.
 * NÃO ativa plano, não muda status e não cria cobrança no sistema: o plano só
 * muda quando o pagamento for confirmado (etapa do webhook).
 */
export const criarCheckoutAssinatura = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parsePlano)
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    const { org, assinatura, supabaseAdmin } = await organizacaoDoDono(ctx);

    const {
      criarCheckoutRecorrente,
      exigirAsaasConfigurado,
      garantirClienteAsaas,
    } = await import("@/lib/assinatura-asaas.server");

    exigirAsaasConfigurado();

    const clienteId = await garantirClienteAsaas(
      org,
      assinatura?.provedor_cliente_id ?? null,
    );

    // Persistência mínima: provedor + cliente. Nada de assinatura/pagamento ainda.
    if (
      assinatura &&
      (assinatura.provedor_cliente_id !== clienteId || assinatura.provedor !== "asaas")
    ) {
      await supabaseAdmin
        .from("subscriptions")
        .update({ provedor: "asaas", provedor_cliente_id: clienteId })
        .eq("id", assinatura.id);
    }

    const url = await criarCheckoutRecorrente({
      org,
      plano: data.plano,
      origem: origemDaRequisicao(),
    });

    return { url };
  });
