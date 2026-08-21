import { brl } from "@/lib/utils";

export type DadosMensagem = {
  empresa: string;
  numero: string;
  cliente?: string | null;
  item?: string | null;
  placa?: string | null;
  total: number;
  link?: string | null;
};

export type TipoMensagem = "orcamento" | "aprovado" | "pronto" | "cobranca" | "acompanhar";

const saudacao = (cliente?: string | null) => (cliente ? `Olá, ${cliente}!` : "Olá!");

const identificacao = (d: DadosMensagem) =>
  [d.item, d.placa].filter(Boolean).join(" · ") || "seu atendimento";

export function mensagemOS(tipo: TipoMensagem, d: DadosMensagem): string {
  const inicio = `${saudacao(d.cliente)} Aqui é da ${d.empresa}.`;
  const ref = `OS ${d.numero} (${identificacao(d)})`;
  const link = d.link ? `\nAcompanhe pelo link: ${d.link}` : "";

  switch (tipo) {
    case "orcamento":
      return `${inicio}\nSegue o orçamento da ${ref}.\nValor total: ${brl(d.total)}.\nPode confirmar se podemos seguir com o serviço?${link}`;
    case "aprovado":
      return `${inicio}\nOrçamento da ${ref} aprovado. Já iniciamos o serviço.\nValor combinado: ${brl(d.total)}.${link}`;
    case "pronto":
      return `${inicio}\nA ${ref} está pronta para retirada.\nValor total: ${brl(d.total)}.${link}`;
    case "acompanhar":
      return `${inicio}\nVocê pode acompanhar a ${ref} pelo link abaixo:${link || "\n(link indisponível)"}`;
    case "cobranca":
      return `${inicio}\nPassando para lembrar do valor em aberto da ${ref}: ${brl(d.total)}.\nQualquer dúvida é só chamar por aqui.`;
  }
}

export const MENSAGENS: { tipo: TipoMensagem; label: string }[] = [
  { tipo: "orcamento", label: "Enviar orçamento" },
  { tipo: "aprovado", label: "Orçamento aprovado" },
  { tipo: "pronto", label: "Item pronto" },
  { tipo: "cobranca", label: "Cobrança" },
  { tipo: "acompanhar", label: "Enviar acompanhamento" },
];

export function linkWhatsapp(telefone: string | null | undefined, texto: string) {
  const numeros = (telefone ?? "").replace(/\D/g, "");
  const destino = numeros ? (numeros.length > 11 ? numeros : `55${numeros}`) : "";
  return `https://wa.me/${destino}?text=${encodeURIComponent(texto)}`;
}
