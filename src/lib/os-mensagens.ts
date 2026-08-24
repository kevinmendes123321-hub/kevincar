import { brl } from "@/lib/utils";

export type DadosMensagem = {
  empresa: string;
  numero: string;
  cliente?: string | null;
  item?: string | null;
  placa?: string | null;
  total: number;
  link?: string | null;
  status?: string | null;
  servico?: string | null;
  data?: string | null;
  hora?: string | null;
  endereco?: string | null;
};

export type TipoMensagem = 
  | "orcamento" 
  | "aprovado" 
  | "iniciado"
  | "concluido"
  | "pronto" 
  | "cobranca" 
  | "acompanhar"
  | "agradecimento";

const saudacao = (cliente?: string | null) => (cliente ? `Olá, ${cliente}!` : "Olá!");

const identificacao = (d: DadosMensagem) =>
  [d.item, d.placa].filter(Boolean).join(" · ") || "seu atendimento";

export function mensagemOS(tipo: TipoMensagem, d: DadosMensagem, template?: string | null): string {
  if (template) {
    return substituirVariaveis(template, d);
  }

  const inicio = `${saudacao(d.cliente)} Aqui é da ${d.empresa}.`;
  const ref = `OS ${d.numero} (${identificacao(d)})`;
  const link = d.link ? `\nAcompanhe pelo link: ${d.link}` : "";

  switch (tipo) {
    case "orcamento":
      return `${inicio}\nSegue o orçamento da ${ref}.\nValor total: ${brl(d.total)}.\nPode confirmar se podemos seguir com o serviço?${link}`;
    case "aprovado":
      return `${inicio}\nOrçamento da ${ref} aprovado. Já iniciamos o serviço.\nValor combinado: ${brl(d.total)}.${link}`;
    case "iniciado":
      return `${inicio}\nO serviço do seu ${identificacao(d)} (OS ${d.numero}) foi iniciado.${link}`;
    case "concluido":
      return `${inicio}\nO serviço do seu ${identificacao(d)} (OS ${d.numero}) foi concluído.${link}`;
    case "pronto":
      return `${inicio}\nA ${ref} está pronta para retirada.\nValor total: ${brl(d.total)}.${link}`;
    case "acompanhar":
      return `${inicio}\nVocê pode acompanhar a ${ref} pelo link abaixo:${link || "\n(link indisponível)"}`;
    case "cobranca":
      return `${inicio}\nPassando para lembrar do valor em aberto da ${ref}: ${brl(d.total)}.\nQualquer dúvida é só chamar por aqui.`;
    case "agradecimento":
      return `${inicio}\nAgradecemos a confiança no nosso trabalho! Seu ${identificacao(d)} está à disposição.`;
    default:
      return "";
  }
}

export function substituirVariaveis(template: string, d: any): string {
  let texto = template;
  
  const vars: Record<string, string | null | undefined> = {
    "{cliente}": d.cliente || "Cliente",
    "{empresa}": d.empresa,
    "{veiculo}": d.item || d.veiculo || "veículo",
    "{placa}": d.placa || "---",
    "{servico}": d.servico || d.titulo || "serviço",
    "{data}": d.data,
    "{hora}": d.hora,
    "{valor}": d.total != null || d.sinalValor != null ? brl(d.total ?? d.sinalValor ?? 0) : "---",
    "{endereco}": d.endereco,
  };

  Object.entries(vars).forEach(([key, val]) => {
    texto = texto.split(key).join(val || "");
  });

  return texto;
}

export const MENSAGENS: { tipo: TipoMensagem; label: string }[] = [
  { tipo: "orcamento", label: "Enviar orçamento" },
  { tipo: "aprovado", label: "Orçamento aprovado" },
  { tipo: "iniciado", label: "Serviço iniciado" },
  { tipo: "concluido", label: "Serviço concluído" },
  { tipo: "pronto", label: "Item pronto" },
  { tipo: "cobranca", label: "Cobrança" },
  { tipo: "acompanhar", label: "Enviar acompanhamento" },
  { tipo: "agradecimento", label: "Agradecimento" },
];

export function linkWhatsapp(telefone: string | null | undefined, texto: string) {
  const numeros = (telefone ?? "").replace(/\D/g, "");
  const destino = numeros ? (numeros.length > 11 ? numeros : `55${numeros}`) : "";
  return `https://wa.me/${destino}?text=${encodeURIComponent(texto)}`;
}

