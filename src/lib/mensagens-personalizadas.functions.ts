import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const obterModelos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await (context.supabase as any)
      .from("message_templates")
      .select("tipo, template")
      .order("tipo");
    
    if (error) throw error;
    return data as { tipo: string; template: string }[];
  });

export const salvarModelo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    tipo: z.string(),
    template: z.string()
  }))
  .handler(async ({ data, context }) => {
    // Busca a organização do usuário para garantir segurança no insert/update
    const { data: membro } = await context.supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", context.userId)
      .eq("ativo", true)
      .maybeSingle();

    if (!membro?.organization_id) throw new Error("Usuário sem organização ativa");

    const { error } = await (context.supabase as any)
      .from("message_templates")
      .upsert({
        organization_id: membro.organization_id,
        tipo: data.tipo,
        template: data.template,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'organization_id, tipo'
      });

    if (error) throw error;
    return { ok: true };
  });

export const restaurarModeloPadrao = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    tipo: z.string()
  }))
  .handler(async ({ data, context }) => {
    const { error } = await (context.supabase as any)
      .from("message_templates")
      .delete()
      .eq("tipo", data.tipo);

    if (error) throw error;
    return { ok: true };
  });
