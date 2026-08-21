import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { PAPEIS_CONVITE } from "@/lib/equipe";
import { exigirRecurso } from "@/lib/plano.server";

type Ctx = { supabase: any; userId: string; claims: Record<string, unknown> };

export type AcessoMembro = {
  user_id: string;
  role: string;
  ativo: boolean;
  email: string | null;
  ultimo_acesso: string | null;
};

export type ConvitePendente = {
  id: string;
  email: string;
  role: string;
  funcionario_id: string | null;
  status: string;
  created_at: string;
  expira_em: string;
};

export type PainelAcessos = {
  membros: AcessoMembro[];
  convites: ConvitePendente[];
  limite: number;
  ocupacao: number;
  acima_do_limite: boolean;
};

async function exigirGestorEquipe(ctx: Ctx) {
  await exigirRecurso(ctx.supabase, "equipe");
  const { data: pode } = await ctx.supabase.rpc("has_permission", {
    _permission: "funcionarios.gerenciar",
    _user_id: ctx.userId,
  });
  if (!pode) throw new Error("Sem permissão para gerenciar os acessos da equipe.");

  const { data: membro } = await ctx.supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", ctx.userId)
    .eq("ativo", true)
    .maybeSingle();
  if (!membro?.organization_id) throw new Error("Usuário sem oficina ativa.");
  return membro.organization_id as string;
}

/** Busca um usuário do Auth pelo e-mail, sem expor dados sensíveis. */
async function buscarUsuarioPorEmail(email: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const alvo = email.trim().toLowerCase();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) break;
    const achado = (data?.users ?? []).find((u) => (u.email ?? "").toLowerCase() === alvo);
    if (achado) return achado;
    if ((data?.users ?? []).length < 200) break;
  }
  return null;
}

function origemDoApp(): string {
  const url = process.env["APP_URL"] ?? process.env["VITE_APP_URL"] ?? "";
  return url.replace(/\/$/, "");
}

/** Painel de acessos da oficina: membros, convites pendentes e ocupação do plano. */
export const listarAcessos = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<PainelAcessos> => {
    const ctx = context as unknown as Ctx;
    const org = await exigirGestorEquipe(ctx);

    const { data: membros } = await ctx.supabase
      .from("organization_members")
      .select("user_id, role, ativo")
      .eq("organization_id", org);

    const { data: convites } = await ctx.supabase
      .from("convites_acesso")
      .select("id, email, role, funcionario_id, status, created_at, expira_em")
      .eq("organization_id", org)
      .eq("status", "pendente")
      .order("created_at", { ascending: false });

    const { data: limite } = await ctx.supabase.rpc("limite_usuarios", { _org: org });
    const { data: ocupacao } = await ctx.supabase.rpc("ocupacao_acessos", { _org: org });

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const lista: AcessoMembro[] = [];
    for (const m of (membros ?? []) as { user_id: string; role: string; ativo: boolean }[]) {
      let email: string | null = null;
      let ultimo: string | null = null;
      try {
        const { data } = await supabaseAdmin.auth.admin.getUserById(m.user_id);
        email = data?.user?.email ?? null;
        ultimo = data?.user?.last_sign_in_at ?? null;
      } catch {
        email = null;
      }
      lista.push({ user_id: m.user_id, role: m.role, ativo: m.ativo, email, ultimo_acesso: ultimo });
    }

    const totalLimite = Number(limite ?? 1);
    const totalOcupacao = Number(ocupacao ?? lista.length);

    return {
      membros: lista,
      convites: (convites ?? []) as ConvitePendente[],
      limite: totalLimite,
      ocupacao: totalOcupacao,
      acima_do_limite:
        lista.filter((m) => m.ativo).length > totalLimite || totalOcupacao > totalLimite,
    };
  });

type EntradaConvite = {
  email: string;
  role: string;
  funcionario_id?: string | null;
  nome?: string | null;
  funcao?: string | null;
};

function validarConvite(data: EntradaConvite): EntradaConvite {
  const email = String(data.email ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Informe um e-mail válido.");
  if (!Object.keys(PAPEIS_CONVITE).includes(data.role)) {
    throw new Error("Papel de acesso inválido.");
  }
  return {
    email,
    role: data.role,
    funcionario_id: data.funcionario_id ?? null,
    nome: data.nome?.trim() || null,
    funcao: data.funcao?.trim() || null,
  };
}

/**
 * Convida um funcionário para ter login. A organização vem sempre do usuário
 * autenticado; a vaga é reservada no banco (lock + limite) antes de tocar no Auth.
 */
export const convidarFuncionario = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(validarConvite)
  .handler(async ({ context, data }) => {
    const ctx = context as unknown as Ctx;
    const org = await exigirGestorEquipe(ctx);

    // Reserva a vaga: valida permissão, papel, recurso e limite dentro da transação.
    const { data: conviteId, error: erroConvite } = await ctx.supabase.rpc(
      "criar_convite_com_limite",
      { _email: data.email, _role: data.role, _funcionario_id: data.funcionario_id },
    );
    if (erroConvite || !conviteId) {
      throw new Error(erroConvite?.message ?? "Não foi possível criar o convite.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cancelar = async (motivo: string) => {
      await supabaseAdmin
        .from("convites_acesso")
        .update({ status: "cancelado" })
        .eq("id", conviteId);
      throw new Error(motivo);
    };

    const redirectTo = `${origemDoApp()}/nova-senha`;
    const existente = await buscarUsuarioPorEmail(data.email);

    let userId: string;
    let criadoAgora = false;

    if (existente) {
      const { data: membroExistente } = await supabaseAdmin
        .from("organization_members")
        .select("organization_id, ativo")
        .eq("user_id", existente.id)
        .maybeSingle();

      if (membroExistente && membroExistente.organization_id !== org) {
        await cancelar("Este e-mail já pertence a outra oficina.");
      }
      if (membroExistente && membroExistente.organization_id === org) {
        await cancelar("Este e-mail já tem acesso a esta oficina.");
      }
      userId = existente.id;
      // Usuário existe no Auth mas ainda não é membro: envia link para definir a senha.
      await supabaseAdmin.auth.resetPasswordForEmail(data.email, { redirectTo });
    } else {
      const { data: convidado, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(
        data.email,
        { redirectTo, data: { organization_id: org, convite_id: conviteId } },
      );
      const usuarioCriado = convidado?.user ?? null;
      if (error || !usuarioCriado) {
        await cancelar(error?.message ?? "Não foi possível enviar o convite por e-mail.");
        throw new Error("Não foi possível enviar o convite por e-mail.");
      }
      userId = usuarioCriado.id;
      criadoAgora = true;
    }

    try {
      const { error: erroMembro } = await supabaseAdmin
        .from("organization_members")
        .insert({
          organization_id: org,
          user_id: userId,
          role: data.role as "gerente" | "mecanico" | "recepcao" | "financeiro" | "staff",
          ativo: true,
        });
      if (erroMembro) throw new Error("Falha ao vincular o acesso à oficina.");

      let funcionarioId = data.funcionario_id ?? null;
      if (funcionarioId) {
        const { error: erroVinculo } = await supabaseAdmin
          .from("funcionarios")
          .update({ user_id: userId, email: data.email })
          .eq("id", funcionarioId)
          .eq("organization_id", org);
        if (erroVinculo) throw new Error(erroVinculo.message);
      } else {
        const { data: novo, error: erroNovo } = await supabaseAdmin
          .from("funcionarios")
          .insert({
            organization_id: org,
            nome: data.nome ?? data.email,
            funcao: data.funcao ?? null,
            email: data.email,
            user_id: userId,
            ativo: true,
          })
          .select("id")
          .single();
        if (erroNovo) throw new Error(erroNovo.message);
        funcionarioId = novo?.id ?? null;
      }

      await supabaseAdmin
        .from("convites_acesso")
        .update({ user_id: userId, funcionario_id: funcionarioId })
        .eq("id", conviteId);

      return { ok: true as const, convite_id: conviteId as string };
    } catch (e) {
      await supabaseAdmin.from("organization_members").delete().eq("user_id", userId).eq("organization_id", org);
      await supabaseAdmin.from("convites_acesso").update({ status: "cancelado" }).eq("id", conviteId);
      if (criadoAgora) await supabaseAdmin.auth.admin.deleteUser(userId);
      throw e instanceof Error ? e : new Error("Não foi possível concluir o convite.");
    }
  });

/** Reenvia o e-mail de um convite pendente. */
export const reenviarConvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { convite_id: string }) => ({ convite_id: String(d.convite_id) }))
  .handler(async ({ context, data }) => {
    const ctx = context as unknown as Ctx;
    const org = await exigirGestorEquipe(ctx);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: convite } = await supabaseAdmin
      .from("convites_acesso")
      .select("id, email, status, organization_id")
      .eq("id", data.convite_id)
      .maybeSingle();
    if (!convite || convite.organization_id !== org || convite.status !== "pendente") {
      throw new Error("Convite não encontrado.");
    }

    const redirectTo = `${origemDoApp()}/nova-senha`;
    const { error } = await supabaseAdmin.auth.resetPasswordForEmail(convite.email, { redirectTo });
    if (error) throw new Error("Não foi possível reenviar o convite.");

    await supabaseAdmin
      .from("convites_acesso")
      .update({ expira_em: new Date(Date.now() + 7 * 86_400_000).toISOString() })
      .eq("id", convite.id);

    return { ok: true as const };
  });

/** Cancela um convite pendente, liberando a vaga. Não apaga funcionário nem histórico. */
export const cancelarConvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { convite_id: string }) => ({ convite_id: String(d.convite_id) }))
  .handler(async ({ context, data }) => {
    const ctx = context as unknown as Ctx;
    const org = await exigirGestorEquipe(ctx);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: convite } = await supabaseAdmin
      .from("convites_acesso")
      .select("id, user_id, status, organization_id")
      .eq("id", data.convite_id)
      .maybeSingle();
    if (!convite || convite.organization_id !== org || convite.status !== "pendente") {
      throw new Error("Convite não encontrado.");
    }

    if (convite.user_id) {
      const { data: usuario } = await supabaseAdmin.auth.admin.getUserById(convite.user_id);
      const nuncaEntrou = !usuario?.user?.last_sign_in_at;
      await supabaseAdmin
        .from("organization_members")
        .delete()
        .eq("organization_id", org)
        .eq("user_id", convite.user_id);
      await supabaseAdmin
        .from("funcionarios")
        .update({ user_id: null })
        .eq("organization_id", org)
        .eq("user_id", convite.user_id);
      if (nuncaEntrou) await supabaseAdmin.auth.admin.deleteUser(convite.user_id);
    }

    await supabaseAdmin.from("convites_acesso").update({ status: "cancelado" }).eq("id", convite.id);
    return { ok: true as const };
  });

/** Ativa ou suspende o acesso de um membro. O funcionário e as OS são preservados. */
export const definirAcessoMembro = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string; ativo: boolean }) => ({
    user_id: String(d.user_id),
    ativo: Boolean(d.ativo),
  }))
  .handler(async ({ context, data }) => {
    const ctx = context as unknown as Ctx;
    await exigirGestorEquipe(ctx);
    const { error } = await ctx.supabase.rpc("definir_acesso_membro", {
      _user_id: data.user_id,
      _ativo: data.ativo,
    });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

/** Remove o login de um funcionário. Mantém o cadastro, as OS e todo o histórico. */
export const removerAcesso = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { user_id: string }) => ({ user_id: String(d.user_id) }))
  .handler(async ({ context, data }) => {
    const ctx = context as unknown as Ctx;
    const org = await exigirGestorEquipe(ctx);
    if (data.user_id === ctx.userId) throw new Error("Você não pode remover o próprio acesso.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: membro } = await supabaseAdmin
      .from("organization_members")
      .select("role")
      .eq("organization_id", org)
      .eq("user_id", data.user_id)
      .maybeSingle();
    if (!membro) throw new Error("Membro não encontrado nesta oficina.");
    if (membro.role === "owner") throw new Error("O acesso do proprietário não pode ser removido.");

    await supabaseAdmin
      .from("organization_members")
      .delete()
      .eq("organization_id", org)
      .eq("user_id", data.user_id);
    // Preserva o funcionário e as OS: só o vínculo de login é desfeito.
    await supabaseAdmin
      .from("funcionarios")
      .update({ user_id: null })
      .eq("organization_id", org)
      .eq("user_id", data.user_id);
    await supabaseAdmin
      .from("convites_acesso")
      .update({ status: "cancelado" })
      .eq("organization_id", org)
      .eq("user_id", data.user_id)
      .eq("status", "pendente");

    return { ok: true as const };
  });

/** Marca como aceito o convite do usuário autenticado (chamado após definir a senha). */
export const marcarConviteAceito = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as unknown as Ctx;
    const email = String(ctx.claims["email"] ?? "").toLowerCase();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const agora = new Date().toISOString();

    await supabaseAdmin
      .from("convites_acesso")
      .update({ status: "aceito", aceito_em: agora, user_id: ctx.userId })
      .eq("status", "pendente")
      .or(`user_id.eq.${ctx.userId}${email ? `,email.eq.${email}` : ""}`);

    return { ok: true as const };
  });
