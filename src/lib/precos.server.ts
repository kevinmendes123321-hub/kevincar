import type { Plano } from "@/lib/planos";

/**
 * Fonte única de verdade dos valores das mensalidades (servidor).
 * O frontend só informa o identificador do plano; o valor cobrado NUNCA
 * vem do cliente.
 */
export const PRECO_MENSAL: Record<Plano, number> = {
  basico: 1.0, // TEMPORÁRIO — teste de cobrança real; voltar para 39.9
  profissional: 69.9,
  premium: 99.9,
};

export const PLANOS_VALIDOS: Plano[] = ["basico", "profissional", "premium"];

export function planoValido(valor: unknown): valor is Plano {
  return typeof valor === "string" && (PLANOS_VALIDOS as string[]).includes(valor);
}

/** Resolve o valor mensal de um plano, recusando qualquer entrada desconhecida. */
export function valorDoPlano(plano: unknown): number {
  if (!planoValido(plano)) throw new Error("Plano inválido.");
  return PRECO_MENSAL[plano];
}

/** Descrição usada nas cobranças/assinaturas do provedor de pagamento. */
export function descricaoDoPlano(plano: Plano) {
  const nomes: Record<Plano, string> = {
    basico: "Básico",
    profissional: "Profissional",
    premium: "Premium",
  };
  return `Gestor Pro — Plano ${nomes[plano]} (mensal)`;
}
