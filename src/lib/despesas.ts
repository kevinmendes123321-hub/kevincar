export const CATEGORIAS_DESPESA = [
  "Aluguel",
  "Energia",
  "Água",
  "Internet / telefone",
  "Salários",
  "Ferramentas",
  "Peças",
  "Combustível",
  "Impostos",
  "Marketing",
  "Manutenção",
  "Outros",
];

export const FORMAS_PAGAMENTO = [
  { value: "dinheiro", label: "Dinheiro" },
  { value: "pix", label: "Pix" },
  { value: "debito", label: "Débito" },
  { value: "credito", label: "Crédito" },
  { value: "transferencia", label: "Transferência" },
  { value: "outro", label: "Outro" },
] as const;

export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number]["value"];

export const formaPagamentoLabel = (v: string | null | undefined) =>
  FORMAS_PAGAMENTO.find((f) => f.value === v)?.label ?? "Não informado";
