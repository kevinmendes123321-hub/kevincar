export function somenteDigitos(valor: string | null | undefined) {
  return (valor ?? "").replace(/\D/g, "");
}

export const CNPJ_INVALIDO = "CNPJ inválido: informe os 14 dígitos.";
export const CNPJ_DUPLICADO = "Já existe uma oficina cadastrada com este CNPJ.";

/**
 * Valida os dígitos verificadores do CNPJ.
 */
export function cnpjValido(valor: string | null | undefined): boolean {
  const d = somenteDigitos(valor);
  if (d.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(d)) return false;

  const calc = (pesoOriginal: number[]) => {
    let soma = 0;
    for (let i = 0; i < pesoOriginal.length; i++) {
      const p = pesoOriginal[i];
      if (p === undefined) continue;
      const char = d[i];
      if (char === undefined) continue;
      soma += Number(char) * p;
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const peso1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const peso2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const dv1 = Number(d[12]);
  const dv2 = Number(d[13]);

  return calc(peso1) === dv1 && calc(peso2) === dv2;
}

/**
 * Normaliza o CNPJ para somente números.
 * Vazio é permitido (devolve null). Quando preenchido, precisa ser válido.
 */
export function normalizarCnpj(valor: string | null | undefined): string | null {
  const digitos = somenteDigitos(valor);
  if (!digitos) return null;
  if (!cnpjValido(digitos)) throw new Error(CNPJ_INVALIDO);
  return digitos;
}
