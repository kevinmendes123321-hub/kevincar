import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Formatação monetária única do sistema: R$ 1.250,00 */
const formatadorBRL = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const brl = (v: number) =>
  formatadorBRL.format(Number.isFinite(Number(v)) ? Number(v) : 0).replace(/\u00a0/g, " ");

/** Converte texto digitado (1.250,00) em número. */
export const parseMoeda = (v: string | number | null | undefined): number => {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (!v) return 0;
  const limpo = String(v)
    .replace(/[^\d,.-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const n = Number(limpo);
  return Number.isFinite(n) ? n : 0;
};

/** Máscara brasileira progressiva para campos de dinheiro: "1250" -> "12,50" */
export const mascaraMoeda = (v: string): string => {
  const digitos = String(v ?? "").replace(/\D/g, "").slice(0, 15);
  if (!digitos) return "";
  const numero = Number(digitos) / 100;
  return numero.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/** Valor numérico -> texto de campo mascarado (sem R$). */
export const moedaParaCampo = (v: number | string | null | undefined): string => {
  if (v === null || v === undefined || v === "") return "";
  const n = typeof v === "number" ? v : parseMoeda(v);
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

