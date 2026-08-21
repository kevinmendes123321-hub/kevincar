import { createHash } from "crypto";
import { getRequestHeader } from "@tanstack/react-start/server";

export const RATE_LIMIT_MSG = "Muitas tentativas. Tente novamente em instantes.";

function hash(valor: string) {
  return createHash("sha256").update(valor).digest("hex");
}

function ipDaRequisicao(): string {
  return (
    getRequestHeader("cf-connecting-ip") ??
    getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
    getRequestHeader("x-real-ip") ??
    "sem-ip"
  );
}

/**
 * Consome uma tentativa para a sessão + tipo de campo, combinada com o IP da requisição.
 * Nunca recebe nem armazena o valor consultado.
 * Limites: 10 por minuto e 60 por hora.
 */
export async function consumirTentativa(escopo: string): Promise<boolean> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const chave = hash(`${ipDaRequisicao()}|${escopo}`);
  const agora = Date.now();


  const janelas: Array<{ ms: number; limite: number }> = [
    { ms: 60_000, limite: 10 },
    { ms: 3_600_000, limite: 60 },
  ];

  for (const j of janelas) {
    const janela = new Date(Math.floor(agora / j.ms) * j.ms).toISOString();
    const { data, error } = await supabaseAdmin.rpc("consumir_tentativa", {
      _chave: `${chave}:${j.ms}`,
      _janela: janela,
      _limite: j.limite,
    });
    // Em caso de falha do controle, bloqueia por segurança apenas se a resposta for explícita
    if (error) continue;
    if (data === false) return false;
  }

  return true;
}

export function ipDaRequisicao(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headers.get("x-real-ip") ??
    "sem-ip"
  );
}

