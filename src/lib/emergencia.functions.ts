import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const respostaSchema = z.enum(["sim", "nao", "nao_sei"]).optional();

const chamadoSchema = z.object({
  nome: z.string().trim().min(3).max(120),
  whatsapp: z.string().trim().min(8).max(25),
  veiculo: z.string().trim().min(1).max(60),
  modelo: z.string().trim().max(60).optional(),
  ano: z.string().trim().max(10).optional(),
  placa: z.string().trim().max(10).optional(),
  endereco: z.string().trim().min(5).max(300),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  descricao: z.string().trim().min(5).max(1000),
  painel_acende: respostaSchema,
  motor_gira: respostaSchema,
  pegou_e_morreu: respostaSchema,
  luz_injecao: respostaSchema,
  suspeita_bateria: respostaSchema,
  aceite_termos: z.literal(true),
  foto_base64: z.string().max(8_000_000).optional(),
});

export type ConfigPublica = {
  taxa_ate_18: number;
  taxa_18_22: number;
  taxa_22_00: number;
  taxa_00_03: number;
  km_incluido: number;
  valor_km_adicional: number;
  oficina_lat: number | null;
  oficina_lng: number | null;
  pix_chave: string | null;
  pix_nome: string | null;
  whatsapp_oficina: string | null;
};

function faixaTaxa(cfg: ConfigPublica, agora: Date): number {
  // Horário de Brasília (UTC-3)
  const hora = (agora.getUTCHours() + 24 - 3) % 24;
  if (hora >= 22) return Number(cfg.taxa_22_00);
  if (hora >= 18) return Number(cfg.taxa_18_22);
  if (hora < 3) return Number(cfg.taxa_00_03);
  return Number(cfg.taxa_ate_18);
}

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371;
  const rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function calcularTaxa(
  cfg: ConfigPublica,
  distanciaKm: number | null,
  agora: Date,
): number {
  const base = faixaTaxa(cfg, agora);
  const km = distanciaKm ?? 0;
  const extra = Math.max(0, km - Number(cfg.km_incluido)) * Number(cfg.valor_km_adicional);
  return Math.round((base + extra) * 100) / 100;
}

const camposPublicos =
  "id, token_publico, nome, veiculo, modelo, ano, placa, endereco, distancia_km, descricao, taxa, status, status_pagamento, created_at";

export const getConfigPublica = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("emergencia_config")
    .select(
      "taxa_ate_18, taxa_18_22, taxa_22_00, taxa_00_03, km_incluido, valor_km_adicional, oficina_lat, oficina_lng, pix_chave, pix_nome, whatsapp_oficina",
    )
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar a configuração.");
  return (data ?? null) as ConfigPublica | null;
});

export const estimarTaxa = createServerFn({ method: "POST" })
  .inputValidator((input: { lat?: number | null; lng?: number | null }) =>
    z
      .object({
        lat: z.number().min(-90).max(90).nullable().optional(),
        lng: z.number().min(-180).max(180).nullable().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cfg } = await supabaseAdmin
      .from("emergencia_config")
      .select("*")
      .limit(1)
      .maybeSingle();
    if (!cfg) throw new Error("Configuração indisponível.");
    const config = cfg as unknown as ConfigPublica;
    let distancia: number | null = null;
    if (
      data.lat != null &&
      data.lng != null &&
      config.oficina_lat != null &&
      config.oficina_lng != null
    ) {
      distancia =
        Math.round(
          haversineKm(config.oficina_lat, config.oficina_lng, data.lat, data.lng) * 10,
        ) / 10;
    }
    return {
      distancia_km: distancia,
      taxa: calcularTaxa(config, distancia, new Date()),
      pix_chave: config.pix_chave,
      pix_nome: config.pix_nome,
    };
  });

export const criarChamado = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => chamadoSchema.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: cfg } = await supabaseAdmin
      .from("emergencia_config")
      .select("*")
      .limit(1)
      .maybeSingle();
    if (!cfg) throw new Error("Configuração indisponível.");
    const config = cfg as unknown as ConfigPublica;

    let distancia: number | null = null;
    if (
      data.lat != null &&
      data.lng != null &&
      config.oficina_lat != null &&
      config.oficina_lng != null
    ) {
      distancia =
        Math.round(
          haversineKm(config.oficina_lat, config.oficina_lng, data.lat, data.lng) * 10,
        ) / 10;
    }
    const taxa = calcularTaxa(config, distancia, new Date());

    let fotoPath: string | null = null;
    if (data.foto_base64?.startsWith("data:image/")) {
      const [meta, conteudo] = data.foto_base64.split(",");
      const ext = meta?.includes("png") ? "png" : "jpg";
      if (conteudo) {
        const bytes = Uint8Array.from(atob(conteudo), (c) => c.charCodeAt(0));
        const nome = `fotos/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabaseAdmin.storage
          .from("emergencia")
          .upload(nome, bytes, { contentType: `image/${ext}` });
        if (!error) fotoPath = nome;
      }
    }

    const { data: inserido, error } = await supabaseAdmin
      .from("chamados_emergencia")
      .insert({
        nome: data.nome,
        whatsapp: data.whatsapp,
        veiculo: data.veiculo,
        modelo: data.modelo ?? null,
        ano: data.ano ?? null,
        placa: data.placa ? data.placa.toUpperCase() : null,
        endereco: data.endereco,
        lat: data.lat ?? null,
        lng: data.lng ?? null,
        distancia_km: distancia,
        descricao: data.descricao,
        painel_acende: data.painel_acende ?? null,
        motor_gira: data.motor_gira ?? null,
        pegou_e_morreu: data.pegou_e_morreu ?? null,
        luz_injecao: data.luz_injecao ?? null,
        suspeita_bateria: data.suspeita_bateria ?? null,
        foto_url: fotoPath,
        taxa,
        aceite_termos: true,
        status: "aguardando_pagamento",
        status_pagamento: "aguardando",
      })
      .select("token_publico, taxa, distancia_km")
      .single();

    if (error) throw new Error("Não foi possível registrar o chamado.");

    return {
      token: inserido.token_publico as string,
      taxa: Number(inserido.taxa),
      distancia_km: inserido.distancia_km ? Number(inserido.distancia_km) : null,
      pix_chave: config.pix_chave,
      pix_nome: config.pix_nome,
      whatsapp_oficina: config.whatsapp_oficina,
    };
  });

export const consultarChamado = createServerFn({ method: "POST" })
  .inputValidator((input: { token: string }) =>
    z.object({ token: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: chamado } = await supabaseAdmin
      .from("chamados_emergencia")
      .select(camposPublicos)
      .eq("token_publico", data.token)
      .maybeSingle();
    if (!chamado) return null;
    const { data: cfg } = await supabaseAdmin
      .from("emergencia_config")
      .select("pix_chave, pix_nome, whatsapp_oficina")
      .limit(1)
      .maybeSingle();
    return { chamado, pix: cfg ?? null };
  });

export const enviarComprovante = createServerFn({ method: "POST" })
  .inputValidator((input: { token: string; arquivo_base64: string }) =>
    z
      .object({
        token: z.string().uuid(),
        arquivo_base64: z.string().max(8_000_000),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: chamado } = await supabaseAdmin
      .from("chamados_emergencia")
      .select("id, status_pagamento")
      .eq("token_publico", data.token)
      .maybeSingle();
    if (!chamado) throw new Error("Chamado não encontrado.");
    if (chamado.status_pagamento === "pago") return { ok: true };

    const [meta, conteudo] = data.arquivo_base64.split(",");
    if (!conteudo) throw new Error("Arquivo inválido.");
    const ext = meta?.includes("png") ? "png" : meta?.includes("pdf") ? "pdf" : "jpg";
    const tipo = ext === "pdf" ? "application/pdf" : `image/${ext}`;
    const bytes = Uint8Array.from(atob(conteudo), (c) => c.charCodeAt(0));
    const nome = `comprovantes/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabaseAdmin.storage
      .from("emergencia")
      .upload(nome, bytes, { contentType: tipo });
    if (error) throw new Error("Não foi possível enviar o comprovante.");

    await supabaseAdmin
      .from("chamados_emergencia")
      .update({ comprovante_url: nome, status_pagamento: "em_analise" })
      .eq("id", chamado.id);

    return { ok: true };
  });

export const listarChamados = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("chamados_emergencia")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw error;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rows = await Promise.all(
      (data ?? []).map(async (c) => {
        const assinar = async (path: string | null) => {
          if (!path) return null;
          const { data: signed } = await supabaseAdmin.storage
            .from("emergencia")
            .createSignedUrl(path, 3600);
          return signed?.signedUrl ?? null;
        };
        return {
          ...c,
          foto_signed: await assinar(c.foto_url),
          comprovante_signed: await assinar(c.comprovante_url),
        };
      }),
    );
    return rows;
  });

export const atualizarStatusChamado = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; status: string }) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum([
          "aguardando_pagamento",
          "novo",
          "aceito",
          "a_caminho",
          "cheguei",
          "finalizado",
          "recusado",
          "cancelado",
        ]),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("chamados_emergencia")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const confirmarPagamento = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; pago: boolean }) =>
    z.object({ id: z.string().uuid(), pago: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("chamados_emergencia")
      .update({
        status_pagamento: data.pago ? "pago" : "aguardando",
        ...(data.pago ? { status: "novo" } : {}),
      })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const excluirChamado = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: chamado } = await context.supabase
      .from("chamados_emergencia")
      .select("foto_url, comprovante_url")
      .eq("id", data.id)
      .maybeSingle();

    const { error } = await context.supabase
      .from("chamados_emergencia")
      .delete()
      .eq("id", data.id);
    if (error) throw error;

    const arquivos = [chamado?.foto_url, chamado?.comprovante_url].filter(
      (p): p is string => Boolean(p),
    );
    if (arquivos.length > 0) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.storage.from("emergencia").remove(arquivos);
    }

    return { ok: true };
  });


export const getConfigAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("emergencia_config")
      .select("*")
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data;
  });

export const salvarConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        taxa_ate_18: z.number().min(0).max(10000),
        taxa_18_22: z.number().min(0).max(10000),
        taxa_22_00: z.number().min(0).max(10000),
        taxa_00_03: z.number().min(0).max(10000),
        km_incluido: z.number().min(0).max(1000),
        valor_km_adicional: z.number().min(0).max(1000),
        oficina_lat: z.number().min(-90).max(90).nullable(),
        oficina_lng: z.number().min(-180).max(180).nullable(),
        pix_chave: z.string().max(200).nullable(),
        pix_nome: z.string().max(120).nullable(),
        whatsapp_oficina: z.string().max(25).nullable(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { id, ...campos } = data;
    const { error } = await context.supabase
      .from("emergencia_config")
      .update(campos)
      .eq("id", id);
    if (error) throw error;
    return { ok: true };
  });
