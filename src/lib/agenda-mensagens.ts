import { brl } from "@/lib/utils";

export type DadosAgendaMensagem = {
  empresa: string;
  cliente?: string | null;
  titulo: string;
  item?: string | null;
  inicio: string;
  link?: string | null;
  sinalValor?: number;
};

export type TipoMensagemAgenda = "confirmacao" | "lembrete" | "reagendado" | "cancelado" | "sinal";

const saudacao = (cliente?: string | null) => (cliente ? `Olá, ${cliente}!` : "Olá!");

const quando = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

export function mensagemAgenda(tipo: TipoMensagemAgenda, d: DadosAgendaMensagem): string {
  const inicio = `${saudacao(d.cliente)} Aqui é da ${d.empresa}.`;
  const ref = [d.titulo, d.item].filter(Boolean).join(" · ");
  const data = quando(d.inicio);
  const link = d.link ? `\nConfirme ou cancele pelo link: ${d.link}` : "";

  switch (tipo) {
    case "confirmacao":
      return `${inicio}\nSeu horário está agendado: ${ref}\nData: ${data}.${link}`;
    case "lembrete":
      return `${inicio}\nLembrete do seu horário: ${ref}\nData: ${data}.\nPodemos confirmar sua presença?${link}`;
    case "reagendado":
      return `${inicio}\nSeu horário foi reagendado: ${ref}\nNova data: ${data}.${link}`;
    case "cancelado":
      return `${inicio}\nSeu horário de ${data} (${ref}) foi cancelado.\nSe quiser, podemos marcar uma nova data.`;
    case "sinal":
      return `${inicio}\nPara reservar o horário de ${data} (${ref}), pedimos um sinal de ${brl(d.sinalValor ?? 0)}.\nAssim que recebermos, o horário fica garantido.`;
  }
}

export const MENSAGENS_AGENDA: { tipo: TipoMensagemAgenda; label: string }[] = [
  { tipo: "confirmacao", label: "Enviar confirmação" },
  { tipo: "lembrete", label: "Enviar lembrete" },
  { tipo: "reagendado", label: "Avisar reagendamento" },
  { tipo: "cancelado", label: "Avisar cancelamento" },
  { tipo: "sinal", label: "Cobrar sinal" },
];
