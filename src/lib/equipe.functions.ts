import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigirRecurso } from "@/lib/plano.server";

type Ctx = { supabase: any; userId: string; claims: Record<string, unknown> };

export type MembroOrg = {
  user_id: string;
  role: string;
  email: string | null;
};

/**
 * Lista os membros com login da própria oficina do usuário autenticado.
 * Serve para vincular um funcionário operacional a um acesso já existente —
 * nunca aceita UUID vindo do frontend e nunca cria login.
 */
export const listarMembrosOrg = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as unknown as Ctx;

    await exigirRecurso(ctx.supabase, "equipe");

    const { data: pode } = await ctx.supabase.rpc("has_permission", {
      _permission: "funcionarios.gerenciar",
      _user_id: ctx.userId,
    });
    if (!pode) throw new Error("Sem permissão para gerenciar a equipe.");

    const { data: membro } = await ctx.supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", ctx.userId)
      .maybeSingle();

    if (!membro?.organization_id) return [] as MembroOrg[];

    // RLS já restringe à própria oficina
    const { data: membros, error } = await ctx.supabase
      .from("organization_members")
      .select("user_id, role")
      .eq("organization_id", membro.organization_id);
    if (error) throw new Error(error.message);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const lista: MembroOrg[] = [];
    for (const m of (membros ?? []) as { user_id: string; role: string }[]) {
      let email: string | null = null;
      try {
        const { data } = await supabaseAdmin.auth.admin.getUserById(m.user_id);
        email = data?.user?.email ?? null;
      } catch {
        email = null;
      }
      lista.push({ user_id: m.user_id, role: m.role, email });
    }
    return lista;
  });
