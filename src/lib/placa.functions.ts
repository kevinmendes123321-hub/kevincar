import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigirRecurso } from "@/lib/plano.server";


export type DadosPlaca = {
  placa: string;
  marca: string;
  modelo: string;
  ano: string;
  cor: string;
  combustivel: string;
  categoria: string;
  chassi: string;
  renavam: string;
  municipio: string;
  uf: string;
};

const PROMPT = `Você é um leitor de placas de veículos brasileiros (padrão Mercosul ABC1D23 e padrão antigo ABC-1234).
Analise a imagem e responda APENAS com um JSON válido, sem markdown, no formato:
{"placa":"","marca":"","modelo":"","ano":"","cor":"","combustivel":"","categoria":"","chassi":"","renavam":"","municipio":"","uf":""}
Regras:
- "placa": somente letras e números em maiúsculo, sem hífen. Se não conseguir ler, use "".
- Preencha marca, modelo, cor e categoria a partir do que for visível na foto do veículo (deixe "" se não der para saber).
- Nunca invente chassi ou renavam: use "" para eles.
- ano, combustivel, municipio e uf só se estiverem visíveis; caso contrário "".`;

export const lerPlaca = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { imagem: string }) => {
    if (typeof data?.imagem !== "string" || !data.imagem.startsWith("data:image/")) {
      throw new Error("Imagem inválida");
    }
    if (data.imagem.length > 8_000_000) throw new Error("Imagem muito grande (máx. ~6MB)");
    return data;
  })
  .handler(async ({ data, context }): Promise<{ ok: boolean; erro?: string; dados?: DadosPlaca }> => {
    await exigirRecurso((context as any).supabase, "leitura_placa");
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { ok: false, erro: "IA não configurada" };


    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3.7-flash",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: PROMPT },
              { type: "image_url", image_url: { url: data.imagem } },
            ],
          },
        ],
      }),
    });

    if (res.status === 429) return { ok: false, erro: "Muitas leituras seguidas. Tente de novo em instantes." };
    if (res.status === 402) return { ok: false, erro: "Créditos de IA esgotados. Adicione créditos para continuar." };
    if (!res.ok) {
      const texto = await res.text();
      console.error("Erro no gateway de IA:", res.status, texto);
      return { ok: false, erro: "Não foi possível ler a placa agora." };
    }

    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const conteudo = json.choices?.[0]?.message?.content ?? "";
    const bruto = conteudo.replace(/```json|```/g, "").trim();

    let parsed: Partial<DadosPlaca>;
    try {
      parsed = JSON.parse(bruto) as Partial<DadosPlaca>;
    } catch {
      const match = bruto.match(/\{[\s\S]*\}/);
      if (!match) return { ok: false, erro: "Não consegui identificar a placa na foto." };
      parsed = JSON.parse(match[0]) as Partial<DadosPlaca>;
    }

    const placa = String(parsed.placa ?? "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (!placa) return { ok: false, erro: "Não consegui identificar a placa na foto." };

    const campo = (v: unknown) => (typeof v === "string" ? v.trim() : "");

    return {
      ok: true,
      dados: {
        placa,
        marca: campo(parsed.marca),
        modelo: campo(parsed.modelo),
        ano: campo(parsed.ano),
        cor: campo(parsed.cor),
        combustivel: campo(parsed.combustivel),
        categoria: campo(parsed.categoria),
        chassi: campo(parsed.chassi),
        renavam: campo(parsed.renavam),
        municipio: campo(parsed.municipio),
        uf: campo(parsed.uf).toUpperCase().slice(0, 2),
      },
    };
  });
