import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigirRecurso } from "@/lib/plano.server";

type Ctx = { supabase: any; userId: string };

export type NovaDespesa = {
  descricao: string;
  categoria: string | null;
  valor: number;
  data: string;
  observacao: string | null;
};

/** Registra uma despesa operacional. Exige o recurso financeiro_avancado. */
export const criarDespesa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: NovaDespesa) => {
    if (!input?.descricao?.trim()) throw new Error("Informe a descrição da despesa.");
    if (!input?.data) throw new Error("Informe a data da despesa.");
    return {
      descricao: input.descricao.trim(),
      categoria: input.categoria?.trim() || null,
      valor: Number(input.valor) || 0,
      data: input.data,
      observacao: input.observacao?.trim() || null,
    } satisfies NovaDespesa;
  })
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    await exigirRecurso(ctx.supabase, "financeiro_avancado");

    const { error } = await ctx.supabase.from("despesas").insert(data);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Exclui uma despesa da própria oficina. Exige o recurso financeiro_avancado. */
export const excluirDespesa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => {
    if (!input?.id) throw new Error("Despesa não informada.");
    return { id: input.id };
  })
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    await exigirRecurso(ctx.supabase, "financeiro_avancado");

    const { error } = await ctx.supabase.from("despesas").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
