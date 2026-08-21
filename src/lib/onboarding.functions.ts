import { createServerFn } from "@tanstack/react-start";

import { CNPJ_DUPLICADO, normalizarCnpj } from "@/lib/cnpj";
import { DIAS_TESTE, parseRegistro } from "@/lib/onboarding.server";

export const registrarOficina = createServerFn({ method: "POST" })
  .inputValidator(parseRegistro)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const cnpjDigitos = normalizarCnpj(data.cnpj);
    if (cnpjDigitos) {
      const { data: existente } = await supabaseAdmin
        .from("organizations")
        .select("id")
        .eq("cnpj_digitos", cnpjDigitos)
        .maybeSingle();
      if (existente) throw new Error(CNPJ_DUPLICADO);
    }


    const { data: criado, error: erroUsuario } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.senha,
      email_confirm: true,
      user_metadata: { nome: data.nome },
    });

    if (erroUsuario || !criado?.user) {
      const msg = String(erroUsuario?.message ?? "");
      if (msg.toLowerCase().includes("already")) {
        throw new Error("Já existe uma conta com esse e-mail.");
      }
      throw new Error("Não foi possível criar a conta. Tente novamente.");
    }

    const userId = criado.user.id;

    try {
      const { data: org, error: erroOrg } = await supabaseAdmin
        .from("organizations")
        .insert({
          nome: data.empresa,
          responsavel: data.nome,
          telefone: data.telefone ?? null,
          email: data.email,
          cnpj: cnpjDigitos,
          tipo_negocio: data.segmento,
          tipo_negocio_outro: data.segmento_outro ?? null,
        })
        .select("id")
        .single();
      if (erroOrg?.code === "23505") throw new Error(CNPJ_DUPLICADO);
      if (erroOrg || !org) throw new Error("Falha ao criar a empresa.");

      const { error: erroMembro } = await supabaseAdmin
        .from("organization_members")
        .insert({ organization_id: org.id, user_id: userId, role: "owner" });
      if (erroMembro) throw new Error("Falha ao vincular o usuário à empresa.");

      const fim = new Date();
      fim.setDate(fim.getDate() + DIAS_TESTE);
      const testeFim = fim.toISOString().slice(0, 10);

      const { error: erroSub } = await supabaseAdmin.from("subscriptions").insert({
        organization_id: org.id,
        plano: "basico",
        status: "teste",
        valor_mensal: 0,
        teste_fim: testeFim,
      });
      if (erroSub) throw new Error("Falha ao criar o período de teste.");

      await supabaseAdmin.from("subscription_history").insert({
        organization_id: org.id,
        acao: "criar",
        plano_novo: "basico",
        status_novo: "teste",
        detalhes: `Cadastro público com teste grátis de ${DIAS_TESTE} dias`,
        admin_user_id: userId,
        admin_email: data.email,
      });

      return { ok: true as const, organization_id: org.id, teste_fim: testeFim };
    } catch (e) {
      await supabaseAdmin.auth.admin.deleteUser(userId);
      throw e instanceof Error ? e : new Error("Não foi possível concluir o cadastro.");
    }
  });
