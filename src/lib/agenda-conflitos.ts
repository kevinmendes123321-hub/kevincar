import { STATUS_OCUPA_AGENDA, type AgendaStatus } from "@/lib/agenda-status";
import { montarInstante, somarMinutos, type Agendamento, type Bloqueio } from "@/lib/agenda";
import {
  descreverDia,
  emMinutos,
  periodosDoDia,
  type PeriodoExpediente,
} from "@/lib/expediente";

export const PASSO_MIN = 15;

const ocupa = (status: string) => STATUS_OCUPA_AGENDA.includes(status as AgendaStatus);

/** Dois intervalos se sobrepõem quando um começa antes do outro terminar. */
export function sobrepoe(aIni: number, aFim: number, bIni: number, bFim: number) {
  return aIni < bFim && aFim > bIni;
}

const ms = (iso: string) => new Date(iso).getTime();

export type Ocupacao = {
  inicio: number;
  fim: number;
  responsavelId: string | null;
  tipo: "agendamento" | "bloqueio";
  rotulo: string;
};

/** Monta a lista de ocupações relevantes de um dia (agendamentos ativos + bloqueios). */
export function ocupacoesDoDia(
  agendamentos: Agendamento[],
  bloqueios: Bloqueio[],
  ignorarId?: string | null,
): Ocupacao[] {
  const deAgenda: Ocupacao[] = agendamentos
    .filter((a) => ocupa(a.status) && a.id !== ignorarId)
    .map((a) => ({
      inicio: ms(a.inicio),
      fim: ms(a.fim),
      responsavelId: a.responsavel_id,
      tipo: "agendamento" as const,
      rotulo: a.titulo ?? "Agendamento",
    }));

  const deBloqueio: Ocupacao[] = bloqueios.map((b) => ({
    inicio: ms(b.inicio),
    fim: ms(b.fim),
    responsavelId: b.responsavel_id,
    tipo: "bloqueio" as const,
    rotulo: b.descricao ?? "Bloqueio",
  }));

  return [...deAgenda, ...deBloqueio];
}

/**
 * Um horário está livre quando nenhuma ocupação do mesmo responsável (ou da empresa
 * inteira, no caso de bloqueios sem responsável) se sobrepõe ao intervalo desejado.
 */
export function horarioLivre(
  ocupacoes: Ocupacao[],
  inicio: number,
  fim: number,
  responsavelId: string | null,
) {
  return !ocupacoes.some((o) => {
    if (!sobrepoe(inicio, fim, o.inicio, o.fim)) return false;
    if (o.tipo === "bloqueio") {
      return o.responsavelId === null || o.responsavelId === responsavelId;
    }
    return responsavelId !== null
      ? o.responsavelId === responsavelId
      : o.responsavelId === null;
  });
}

export type Conflito = { ok: boolean; mensagem?: string };

export function checarConflito(
  ocupacoes: Ocupacao[],
  dia: string,
  hora: string,
  duracao: number,
  responsavelId: string | null,
): Conflito {
  const inicio = new Date(montarInstante(dia, hora)).getTime();
  const fim = inicio + duracao * 60_000;
  const choque = ocupacoes.find((o) => {
    if (!sobrepoe(inicio, fim, o.inicio, o.fim)) return false;
    if (o.tipo === "bloqueio") return o.responsavelId === null || o.responsavelId === responsavelId;
    return responsavelId !== null ? o.responsavelId === responsavelId : o.responsavelId === null;
  });
  if (!choque) return { ok: true };
  return {
    ok: false,
    mensagem:
      choque.tipo === "bloqueio"
        ? "Existe um bloqueio na agenda neste período. Escolha outro horário."
        : "Já existe um agendamento para este responsável neste horário.",
  };
}

/** Horários livres do dia, respeitando expediente, duração e ocupações. */
export function horariosDisponiveis(
  expediente: PeriodoExpediente[],
  dia: string,
  duracao: number,
  ocupacoes: Ocupacao[],
  responsavelId: string | null,
): string[] {
  const diaSemana = new Date(`${dia}T12:00:00`).getDay();
  const periodos = periodosDoDia(expediente, diaSemana);
  const janelas = periodos.length
    ? periodos.map((p) => ({ de: emMinutos(p.inicio), ate: emMinutos(p.fim) }))
    : [{ de: 0, ate: 24 * 60 }];

  const livres: string[] = [];
  for (const janela of janelas) {
    for (let m = janela.de; m + duracao <= janela.ate; m += PASSO_MIN) {
      const hora = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
      const inicio = new Date(montarInstante(dia, hora)).getTime();
      if (horarioLivre(ocupacoes, inicio, inicio + duracao * 60_000, responsavelId)) {
        livres.push(hora);
      }
    }
  }
  return livres;
}

export function resumoExpedienteDoDia(expediente: PeriodoExpediente[], dia: string) {
  if (expediente.length === 0) return null;
  return descreverDia(expediente, new Date(`${dia}T12:00:00`).getDay());
}

export const faixaHoraria = (dia: string, hora: string, duracao: number) => ({
  inicio: montarInstante(dia, hora),
  fim: montarInstante(dia, somarMinutos(hora, duracao)),
});
