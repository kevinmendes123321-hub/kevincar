/**
 * Validações dos dados de cobrança (usadas no navegador e no servidor).
 * Nenhuma chamada de rede aqui.
 */

export type DadosCobranca = {
  responsavel: string;
  documento: string;
  email: string;
  telefone: string;
  cep: string;
  endereco: string;
  endereco_numero: string;
  endereco_complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export const COBRANCA_VAZIA: DadosCobranca = {
  responsavel: "",
  documento: "",
  email: "",
  telefone: "",
  cep: "",
  endereco: "",
  endereco_numero: "",
  endereco_complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
};

export const digitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");

export function nomeCompletoValido(nome: string) {
  const partes = nome.trim().split(/\s+/).filter((p) => p.length >= 2);
  return partes.length >= 2;
}

function dvCpf(doc: string) {
  if (/^(\d)\1{10}$/.test(doc)) return false;
  const calc = (base: number) => {
    let soma = 0;
    for (let i = 0; i < base; i++) soma += Number(doc[i]) * (base + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(doc[9]) && calc(10) === Number(doc[10]);
}

function dvCnpj(doc: string) {
  if (/^(\d)\1{13}$/.test(doc)) return false;
  const calc = (base: number) => {
    const pesos = base === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let soma = 0;
    for (let i = 0; i < base; i++) soma += Number(doc[i]) * (pesos[i] as number);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(doc[12]) && calc(13) === Number(doc[13]);
}

export function documentoValido(valor: string) {
  const doc = digitos(valor);
  if (doc.length === 11) return dvCpf(doc);
  if (doc.length === 14) return dvCnpj(doc);
  return false;
}

export function emailValido(valor: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim());
}

export const UFS = [
  "AC","AL","AM","AP","BA","CE","DF","ES","GO","MA","MG","MS","MT","PA","PB","PE","PI","PR","RJ","RN","RO","RR","RS","SC","SE","SP","TO",
];

/** Devolve mensagens de erro por campo (objeto vazio = tudo certo). */
export function validarCobranca(d: DadosCobranca): Partial<Record<keyof DadosCobranca, string>> {
  const erros: Partial<Record<keyof DadosCobranca, string>> = {};
  if (!nomeCompletoValido(d.responsavel)) {
    erros.responsavel = "Informe seu nome completo.";
  }
  const doc = digitos(d.documento);
  if (!documentoValido(doc)) {
    erros.documento =
      doc.length > 11 ? "Informe um CNPJ válido." : "Informe um CPF válido.";
  }
  if (!emailValido(d.email)) erros.email = "Informe um e-mail válido.";
  const tel = digitos(d.telefone);
  if (tel.length < 10 || tel.length > 11) {
    erros.telefone = "Informe um telefone com DDD válido.";
  }
  if (digitos(d.cep).length !== 8) erros.cep = "Informe um CEP válido com 8 dígitos.";
  if (d.endereco.trim().length < 3) erros.endereco = "Informe o endereço.";
  if (!d.endereco_numero.trim()) erros.endereco_numero = "Informe o número do endereço.";
  if (d.bairro.trim().length < 2) erros.bairro = "Informe o bairro.";
  if (d.cidade.trim().length < 2) erros.cidade = "Informe a cidade.";
  if (!UFS.includes(d.uf.trim().toUpperCase())) erros.uf = "Informe uma UF válida.";
  return erros;
}

export function cobrancaCompleta(d: DadosCobranca) {
  return Object.keys(validarCobranca(d)).length === 0;
}

export const formatarCep = (v: string) => {
  const d = digitos(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};

export function formatarDocumento(v: string) {
  const d = digitos(v).slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return d
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
}
