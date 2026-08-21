import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { AgendaStatus } from "@/lib/agenda-status";

export type Agendamento = {
  id: string;
  cliente_id: string | null;
  veiculo_id: string | null;
  servico_id: string | null;
  responsavel_id: string | null;
  titulo: string | null;
  inicio: string;
  fim: string;
  status: AgendaStatus;
  origem: string;
  observacao: string | null;
  created_at: string;
};

const CAMPOS =
  "id, cliente_id, veiculo_id, servico_id, responsavel_id, titulo, inicio, fim, status, origem, observacao, created_at";

/** Data no formato YYYY-MM-DD, no fuso do navegador. */
export function diaISO(d: Date) {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60_000).toISOString().slice(0, 10);
}

export function hojeISO() {
  return diaISO(new Date());
}

export function somarDias(dia: string, dias: number) {
  const d = new Date(`${dia}T12:00:00`);
  d.setDate(d.getDate() + dias);
  return diaISO(d);
}

/** Converte dia + hora local em timestamp ISO. */
export function montarInstante(dia: string, hora: string) {
  return new Date(`${dia}T${hora}:00`).toISOString();
}

export function horaLocal(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function dataLongaBR(dia: string) {
  return new Date(`${dia}T12:00:00`).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  });
}

export function somarMinutos(hora: string, minutos: number) {
  const [h = 0, m = 0] = hora.split(":").map(Number);
  const total = (h * 60 + m + minutos + 24 * 60) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function duracaoMin(inicio: string, fim: string) {
  return Math.max(0, Math.round((new Date(fim).getTime() - new Date(inicio).getTime()) / 60000));
}

/** Agendamentos de um dia (ordenados por horário). */
export function useAgendamentosDoDia(dia: string, habilitado = true) {
  return useQuery({
    queryKey: ["agendamentos", dia],
    enabled: habilitado,
    queryFn: async () => {
      const inicio = new Date(`${dia}T00:00:00`).toISOString();
      const fim = new Date(`${dia}T23:59:59.999`).toISOString();
      const { data, error } = await supabase
        .from("agendamentos")
        .select(CAMPOS)
        .gte("inicio", inicio)
        .lte("inicio", fim)
        .order("inicio", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as Agendamento[];
    },
  });
}
