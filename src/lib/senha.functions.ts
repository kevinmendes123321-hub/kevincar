import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseNovaSenha } from "@/lib/senha.server";

/** Redefine a senha do usuário autenticado aplicando as regras de força no servidor. */
export const redefinirSenha = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseNovaSenha)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(context.userId, {
      password: data.senha,
    });
    if (error) throw new Error("Não foi possível redefinir a senha. Tente novamente.");
    return { ok: true as const };
  });
