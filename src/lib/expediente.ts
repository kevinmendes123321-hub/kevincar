import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type PeriodoExpediente = {
  id?: string;
  dia_semana: number;
  inicio: string;
  fim: string;
  ativo: boolean;
};

export const DIAS_SEMANA = [
  { valor: 0, nome: "Domingo", curto: "Dom" },
  { valor: 1, nome: "Segunda", curto: "Seg" },
  { valor: 2, nome: "Terça", curto: "Ter" },
  { valor: 3, nome: "Quarta", curto: "Qua" },
  { valor: 4, nome: "Quinta", curto: "Qui" },
  { valor: 5, nome: "Sexta", curto: "Sex" },
  { valor: 6, nome: "Sábado", curto: "Sáb" },
];

export const CHAVE_EXPEDIENTE = ["expediente"] as const;

/** "08:00:00" -> "08:00" */
export const hhmm = (hora: string) => hora.slice(0, 5);

export const emMinutos = (hora: string) => {
  const [h = 0, m = 0] = hhmm(hora).split(":").map(Number);
  return h * 60 + m;
};

/** Sugestão exibida quando a empresa ainda não configurou nada. Só grava ao salvar. */
export function expedienteSugerido(): PeriodoExpediente[] {
  const semana: PeriodoExpediente[] = [];
  for (let dia = 1; dia <= 5; dia++) {
    semana.push({ dia_semana: dia, inicio: "08:00", fim: "12:00", ativo: true });
    semana.push({ dia_semana: dia, inicio: "14:00", fim: "18:00", ativo: true });
  }
  semana.push({ dia_semana: 6, inicio: "08:00", fim: "12:00", ativo: true });
  return semana;
}

export function periodosDoDia(periodos: PeriodoExpediente[], diaSemana: number) {
  return periodos
    .filter((p) => p.dia_semana === diaSemana && p.ativo)
    .sort((a, b) => emMinutos(a.inicio) - emMinutos(b.inicio));
}

export function descreverDia(periodos: PeriodoExpediente[], diaSemana: number) {
  const doDia = periodosDoDia(periodos, diaSemana);
  if (doDia.length === 0) return "fechado";
  return doDia.map((p) => `${hhmm(p.inicio)} às ${hhmm(p.fim)}`).join(" e ");
}

export type ChecagemExpediente = { ok: boolean; mensagem?: string };

/**
 * Confere se o agendamento cabe inteiro dentro de um período do dia.
 * Sem expediente configurado nada é bloqueado.
 */
export function dentroDoExpediente(
  periodos: PeriodoExpediente[],
  diaSemana: number,
  horaInicio: string,
  duracaoMin: number,
): ChecagemExpediente {
  if (periodos.filter((p) => p.ativo).length === 0) return { ok: true };

  const nomeDia = DIAS_SEMANA.find((d) => d.valor === diaSemana)?.nome ?? "Este dia";
  const doDia = periodosDoDia(periodos, diaSemana);
  if (doDia.length === 0) {
    return { ok: false, mensagem: `${nomeDia} está marcado como fechado no expediente.` };
  }

  const inicio = emMinutos(horaInicio);
  const fim = inicio + Math.max(0, duracaoMin);
  const cabe = doDia.some((p) => inicio >= emMinutos(p.inicio) && fim <= emMinutos(p.fim));
  if (cabe) return { ok: true };

  return {
    ok: false,
    mensagem: `Fora do expediente: ${nomeDia} atende das ${descreverDia(periodos, diaSemana)}.`,
  };
}

export function useExpediente(habilitado = true) {
  return useQuery({
    queryKey: CHAVE_EXPEDIENTE,
    enabled: habilitado,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("expediente")
        .select("id, dia_semana, inicio, fim, ativo")
        .order("dia_semana")
        .order("inicio");
      if (error) throw error;
      return (data ?? []).map((p) => ({
        ...p,
        inicio: hhmm(p.inicio as string),
        fim: hhmm(p.fim as string),
      })) as PeriodoExpediente[];
    },
  });
}
