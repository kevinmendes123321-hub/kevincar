export type AgendaStatus =
  | "agendado"
  | "confirmado"
  | "em_atendimento"
  | "concluido"
  | "cancelado"
  | "nao_compareceu";

export const AGENDA_STATUS_PADRAO: AgendaStatus = "agendado";

type Def = { value: AgendaStatus; label: string; classe: string };

export const AGENDA_STATUS: Def[] = [
  { value: "agendado", label: "Agendado", classe: "bg-muted text-muted-foreground" },
  { value: "confirmado", label: "Confirmado", classe: "bg-primary/15 text-primary" },
  {
    value: "em_atendimento",
    label: "Em atendimento",
    classe: "bg-warning/25 text-warning-foreground",
  },
  { value: "concluido", label: "Concluído", classe: "bg-success/15 text-success" },
  { value: "cancelado", label: "Cancelado", classe: "bg-destructive/10 text-destructive" },
  {
    value: "nao_compareceu",
    label: "Não compareceu",
    classe: "bg-destructive/10 text-destructive",
  },
];

const MAPA = new Map(AGENDA_STATUS.map((s) => [s.value, s]));

export function agendaStatusDef(status?: string | null): Def {
  return (
    MAPA.get((status ?? "") as AgendaStatus) ?? {
      value: AGENDA_STATUS_PADRAO,
      label: status || "Agendado",
      classe: "bg-muted text-muted-foreground",
    }
  );
}

/** Status que ainda ocupam a agenda (usados na checagem de conflito). */
export const STATUS_OCUPA_AGENDA: AgendaStatus[] = [
  "agendado",
  "confirmado",
  "em_atendimento",
];

/** Fluxo permitido: cada status indica para onde pode avançar. */
export const TRANSICOES: Record<AgendaStatus, AgendaStatus[]> = {
  agendado: ["confirmado", "em_atendimento", "cancelado", "nao_compareceu"],
  confirmado: ["em_atendimento", "cancelado", "nao_compareceu"],
  em_atendimento: ["concluido", "cancelado"],
  concluido: [],
  cancelado: ["agendado"],
  nao_compareceu: ["agendado"],
};

export function proximosStatus(status?: string | null): Def[] {
  const atual = (status ?? AGENDA_STATUS_PADRAO) as AgendaStatus;
  return (TRANSICOES[atual] ?? []).map((s) => agendaStatusDef(s));
}

/** Status finalizados não voltam a ocupar horário nem podem ser reagendados. */
export const STATUS_ENCERRADO: AgendaStatus[] = ["concluido", "cancelado", "nao_compareceu"];

