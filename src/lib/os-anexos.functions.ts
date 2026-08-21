import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigirRecurso } from "@/lib/plano.server";

const VALIDADE_URL_SEGUNDOS = 300;
const BUCKET = "emergencia";

const parseListar = (input: unknown) =>
  z.object({ lancamento_id: z.string().uuid() }).parse(input);

const parseEnviar = (input: unknown) =>
  z
    .object({
      lancamento_id: z.string().uuid(),
      arquivo_base64: z.string().max(8_000_000),
      etapa: z.enum(["entrada", "diagnostico", "durante", "depois", "evidencia"]),
      legenda: z.string().trim().max(120).optional(),
      visivel_cliente: z.boolean().default(false),
    })
    .parse(input);

const parseAnexo = (input: unknown) => z.object({ id: z.string().uuid() }).parse(input);

const parseVisibilidade = (input: unknown) =>
  z.object({ id: z.string().uuid(), visivel_cliente: z.boolean() }).parse(input);

export const listarAnexos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseListar)
  .handler(async ({ data, context }) => {
    const { data: linhas, error } = await context.supabase
      .from("os_anexos")
      .select("id, storage_path, legenda, etapa, visivel_cliente, tipo_midia, created_at")
      .eq("lancamento_id", data.lancamento_id)
      .order("created_at");
    if (error) throw error;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return Promise.all(
      (linhas ?? []).map(async (a) => {
        const { data: signed } = await supabaseAdmin.storage
          .from(BUCKET)
          .createSignedUrl(a.storage_path, VALIDADE_URL_SEGUNDOS);
        return {
          id: a.id,
          etapa: a.etapa,
          legenda: a.legenda,
          visivel_cliente: a.visivel_cliente,
          url: signed?.signedUrl ?? null,
        };
      }),
    );
  });

export const enviarAnexo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseEnviar)
  .handler(async ({ data, context }) => {
    await exigirRecurso(context.supabase, "anexos_os");
    const { data: os } = await (context.supabase as any)
      .from("os_operacional")
      .select("id")
      .eq("id", data.lancamento_id)
      .maybeSingle();
    if (!os) throw new Error("Ordem de serviço não encontrada.");

    const [meta, conteudo] = data.arquivo_base64.split(",");
    if (!conteudo || !meta?.startsWith("data:image/")) throw new Error("Envie uma imagem.");
    const ext = meta.includes("png") ? "png" : meta.includes("webp") ? "webp" : "jpg";
    const bytes = Uint8Array.from(atob(conteudo), (c) => c.charCodeAt(0));
    const caminho = `os/${data.lancamento_id}/${crypto.randomUUID()}.${ext}`;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: erroUpload } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(caminho, bytes, { contentType: `image/${ext}` });
    if (erroUpload) throw new Error("Não foi possível enviar a foto.");

    const { error } = await context.supabase.from("os_anexos").insert({
      lancamento_id: data.lancamento_id,
      storage_path: caminho,
      tipo_midia: "imagem",
      mime_type: `image/${ext}`,
      etapa: data.etapa,
      legenda: data.legenda ?? null,
      tamanho_bytes: bytes.length,
      visivel_cliente: data.visivel_cliente,
    });
    if (error) {
      await supabaseAdmin.storage.from(BUCKET).remove([caminho]);
      throw new Error("Não foi possível registrar a foto.");
    }

    return { ok: true };
  });

export const alternarVisibilidadeAnexo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseVisibilidade)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("os_anexos")
      .update({ visivel_cliente: data.visivel_cliente })
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const removerAnexo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(parseAnexo)
  .handler(async ({ data, context }) => {
    const { data: anexo } = await context.supabase
      .from("os_anexos")
      .select("storage_path")
      .eq("id", data.id)
      .maybeSingle();
    if (!anexo) throw new Error("Foto não encontrada.");

    const { error } = await context.supabase.from("os_anexos").delete().eq("id", data.id);
    if (error) throw error;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.storage.from(BUCKET).remove([anexo.storage_path]);
    return { ok: true };
  });
