/** Rótulos e funções profissionais da equipe, adaptados por segmento. */

export type RotuloEquipe = {
  /** título da página */
  titulo: string;
  /** singular, usado em botões e formulários */
  singular: string;
  /** plural curto, usado no menu */
  menu: string;
};

const ROTULOS: Record<string, RotuloEquipe> = {
  automotiva: { titulo: "Mecânicos", singular: "Mecânico", menu: "Mecânicos" },
  mecanica: { titulo: "Mecânicos", singular: "Mecânico", menu: "Mecânicos" },
  moto: { titulo: "Mecânicos", singular: "Mecânico", menu: "Mecânicos" },
  autoeletrica: { titulo: "Equipe / Técnicos", singular: "Técnico", menu: "Equipe" },
  eletrica: { titulo: "Equipe / Técnicos", singular: "Técnico", menu: "Equipe" },
  bicicleta: { titulo: "Equipe / Técnicos", singular: "Técnico", menu: "Equipe" },
  outro: { titulo: "Equipe / Funcionários", singular: "Funcionário", menu: "Equipe" },
};

const PADRAO: RotuloEquipe = {
  titulo: "Equipe / Funcionários",
  singular: "Funcionário",
  menu: "Equipe",
};

export function rotuloEquipe(tipoNegocio?: string | null): RotuloEquipe {
  return ROTULOS[tipoNegocio ?? ""] ?? PADRAO;
}

const FUNCOES: Record<string, string[]> = {
  automotiva: ["Mecânico", "Auxiliar de mecânico", "Eletricista automotivo", "Funileiro", "Recepção"],
  mecanica: ["Mecânico", "Auxiliar de mecânico", "Eletricista automotivo", "Recepção"],
  moto: ["Mecânico de motos", "Auxiliar", "Recepção"],
  autoeletrica: ["Eletricista automotivo", "Técnico", "Auxiliar", "Recepção"],
  eletrica: ["Eletricista", "Técnico", "Auxiliar", "Recepção"],
  bicicleta: ["Técnico de bicicletas", "Auxiliar", "Atendimento"],
};

const FUNCOES_PADRAO = ["Técnico", "Auxiliar", "Atendimento", "Administrativo"];

export function funcoesSugeridas(tipoNegocio?: string | null): string[] {
  return FUNCOES[tipoNegocio ?? ""] ?? FUNCOES_PADRAO;
}

export const PAPEIS_ACESSO: Record<string, string> = {
  owner: "Dono",
  gerente: "Gerente",
  mecanico: "Mecânico",
  recepcao: "Recepção",
  financeiro: "Financeiro",
  staff: "Equipe",
};

/** Papéis que podem ser concedidos por convite — owner nunca entra aqui. */
export const PAPEIS_CONVITE: Record<string, string> = {
  gerente: "Gerente",
  mecanico: "Mecânico",
  recepcao: "Recepção",
  financeiro: "Financeiro",
  staff: "Equipe",
};

export const rotuloPapel = (papel?: string | null) =>
  papel ? (PAPEIS_ACESSO[papel] ?? papel) : null;
