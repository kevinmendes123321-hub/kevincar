import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigirRecurso } from "@/lib/plano.server";

type Ctx = { supabase: any; userId: string };

/**
 * Salva a meta de faturamento mensal da própria oficina.
 * Exige o recurso financeiro_avancado (a RLS de organizations sozinha não
 * conhece o plano).
 */
export const salvarMetaFaturamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { meta: number | null }) => {
    const meta = input?.meta == null ? null : Number(input.meta);
    if (meta != null && (!Number.isFinite(meta) || meta < 0)) {
      throw new Error("Meta inválida.");
    }
    return { meta };
  })
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    await exigirRecurso(ctx.supabase, "financeiro_avancado");

    const { data: org } = await ctx.supabase.rpc("current_org_id");
    if (!org) throw new Error("Oficina não encontrada.");

    const { error } = await ctx.supabase
      .from("organizations")
      .update({ meta_faturamento_mensal: data.meta })
      .eq("id", org);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
