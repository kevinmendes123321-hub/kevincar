export function somenteDigitos(valor: string | null | undefined) {
  return (valor ?? "").replace(/\D/g, "");
}

export const CNPJ_INVALIDO = "CNPJ inválido: informe os 14 dígitos.";
export const CNPJ_DUPLICADO = "Já existe uma oficina cadastrada com este CNPJ.";

/**
 * Normaliza o CNPJ para somente números.
 * Vazio é permitido (devolve null). Quando preenchido, precisa ter 14 dígitos.
 */
export function normalizarCnpj(valor: string | null | undefined): string | null {
  const digitos = somenteDigitos(valor);
  if (!digitos) return null;
  if (digitos.length !== 14) throw new Error(CNPJ_INVALIDO);
  return digitos;
}
