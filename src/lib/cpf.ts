import { somenteDigitos } from "@/lib/cnpj";

export const CPF_INVALIDO = "CPF inválido.";
export const CPF_DUPLICADO = "Este CPF já está cadastrado.";

/** Valida os dígitos verificadores do CPF. */
export function cpfValido(valor: string | null | undefined): boolean {
  const d = somenteDigitos(valor);
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;

  const calc = (ate: number) => {
    let soma = 0;
    for (let i = 0; i < ate; i++) soma += Number(d[i]) * (ate + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

/**
 * Normaliza o CPF para somente números.
 * Vazio devolve null. Quando preenchido, precisa ser um CPF válido.
 */
export function normalizarCpf(valor: string | null | undefined): string | null {
  const digitos = somenteDigitos(valor);
  if (!digitos) return null;
  if (!cpfValido(digitos)) throw new Error(CPF_INVALIDO);
  return digitos;
}

export function mascararCpf(valor: string) {
  const d = somenteDigitos(valor).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

export function mascararCnpj(valor: string) {
  const d = somenteDigitos(valor).slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}
