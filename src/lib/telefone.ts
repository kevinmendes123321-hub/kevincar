import { somenteDigitos } from "@/lib/cnpj";

export const TELEFONE_INVALIDO =
  "Informe um telefone válido com DDD: 10 dígitos (fixo) ou 11 dígitos (celular).";

/** Aceita fixo (10 dígitos) ou celular (11 dígitos), sempre com DDD válido. */
export function telefoneValido(valor: string | null | undefined): boolean {
  const d = somenteDigitos(valor);
  if (d.length !== 10 && d.length !== 11) return false;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;
  if (d.length === 11 && d[2] !== "9") return false;
  if (/^(\d)\1+$/.test(d)) return false;
  return true;
}

/** Máscara (00) 0000-0000 para fixo e (00) 00000-0000 para celular. */
export function mascararTelefone(valor: string | null | undefined): string {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Somente números, no máximo 11 dígitos (formato salvo no banco). */
export const normalizarTelefoneEntrada = (valor: string | null | undefined) =>
  somenteDigitos(valor).slice(0, 11);

/** Vazio devolve null; preenchido precisa ser válido. */
export function normalizarTelefone(valor: string | null | undefined): string | null {
  const d = normalizarTelefoneEntrada(valor);
  if (!d) return null;
  if (!telefoneValido(d)) throw new Error(TELEFONE_INVALIDO);
  return d;
}
