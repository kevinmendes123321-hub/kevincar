import { brl } from "@/lib/utils";

export type DadosMensagem = {
  empresa: string;
  numero: string;
  cliente?: string | null;
  item?: string | null;
  placa?: string | null;
  total: number;
};

export type TipoMensagem = "orcamento" | "aprovado" | "pronto" | "cobranca";

const saudacao = (cliente?: string | null) => (cliente ? `Olá, ${cliente}!` : "Olá!");

const identificacao = (d: DadosMensagem) =>
  [d.item, d.placa].filter(Boolean).join(" · ") || "seu atendimento";

export function mensagemOS(tipo: TipoMensagem, d: DadosMensagem): string {
  const inicio = `${saudacao(d.cliente)} Aqui é da ${d.empresa}.`;
  const ref = `OS ${d.numero} (${identificacao(d)})`;

  switch (tipo) {
    case "orcamento":
      return `${inicio}\nSegue o orçamento da ${ref}.\nValor total: ${brl(d.total)}.\nPode confirmar se podemos seguir com o serviço?`;
    case "aprovado":
      return `${inicio}\nOrçamento da ${ref} aprovado. Já iniciamos o serviço.\nValor combinado: ${brl(d.total)}.`;
    case "pronto":
      return `${inicio}\nA ${ref} está pronta para retirada.\nValor total: ${brl(d.total)}.`;
    case "cobranca":
      return `${inicio}\nPassando para lembrar do valor em aberto da ${ref}: ${brl(d.total)}.\nQualquer dúvida é só chamar por aqui.`;
  }
}

export const MENSAGENS: { tipo: TipoMensagem; label: string }[] = [
  { tipo: "orcamento", label: "Enviar orçamento" },
  { tipo: "aprovado", label: "Orçamento aprovado" },
  { tipo: "pronto", label: "Item pronto" },
  { tipo: "cobranca", label: "Cobrança" },
];

export function linkWhatsapp(telefone: string | null | undefined, texto: string) {
  const numeros = (telefone ?? "").replace(/\D/g, "");
  const destino = numeros ? (numeros.length > 11 ? numeros : `55${numeros}`) : "";
  return `https://wa.me/${destino}?text=${encodeURIComponent(texto)}`;
}
