import type { OsStatus } from "@/lib/os-status";

/** Status que representam serviço aprovado/realizado — únicos que entram no financeiro. */
export const STATUS_RECEITA: OsStatus[] = [
  "aprovado",
  "em_servico",
  "aguardando_peca",
  "finalizado",
  "entregue",
  "concluido",
];

/** Status que ficam fora do faturamento (aparecem só como orçamento). */
export const STATUS_FORA_RECEITA: OsStatus[] = [
  "orcamento",
  "aguardando_aprovacao",
  "recusado",
  "cancelado",
];

export type OsFinanceira = {
  id: string;
  data: string;
  status?: string | null;
  valor?: number | null;
  valor_scanner?: number | null;
  pago?: boolean | null;
  situacao_pagamento?: string | null;
  valor_recebido?: number | null;
};

export type ItemFinanceiro = {
  lancamento_id: string;
  nome: string;
  tipo?: string | null;
  valor?: number | null;
  quantidade?: number | null;
  custo_unitario?: number | null;
};

export type Despesa = {
  id: string;
  descricao: string;
  categoria?: string | null;
  valor: number;
  data: string;
  observacao?: string | null;
};

export const contaComoReceita = (status: string | null | undefined) =>
  STATUS_RECEITA.includes((status ?? "concluido") as OsStatus);

export const valorOS = (l: OsFinanceira) =>
  Number(l.valor ?? 0) + Number(l.valor_scanner ?? 0);

export type Resumo = {
  faturamento: number;
  recebido: number;
  pendente: number;
  maoDeObra: number;
  pecasVendidas: number;
  custoPecas: number;
  despesas: number;
  resultado: number;
  quantidade: number;
  ticketMedio: number;
  emOrcamentoValor: number;
  emOrcamentoQtd: number;
};

export function calcularResumo(
  lancamentos: OsFinanceira[],
  itens: ItemFinanceiro[],
  despesas: Despesa[],
): Resumo {
  const validos = lancamentos.filter((l) => contaComoReceita(l.status));
  const fora = lancamentos.filter((l) => !contaComoReceita(l.status));
  const ids = new Set(validos.map((l) => l.id));
  const itensValidos = itens.filter((i) => ids.has(i.lancamento_id));

  const faturamento = validos
    .filter((l) => l.situacao_pagamento !== "garantia" && l.situacao_pagamento !== "cortesia")
    .reduce((a, l) => a + valorOS(l), 0);
    
  const recebido = validos.reduce((a, l) => {
    if (l.situacao_pagamento === "pago") return a + valorOS(l);
    if (l.situacao_pagamento === "pago_parcialmente") return a + Number(l.valor_recebido ?? 0);
    // Casos legados
    if (!l.situacao_pagamento && l.pago) return a + valorOS(l);
    return a;
  }, 0);
  
  const pendente = faturamento - recebido;

  const soma = (tipo: "peca" | "servico", campo: "valor" | "custo_unitario") =>
    itensValidos
      .filter((i) => (tipo === "peca" ? i.tipo === "peca" : i.tipo !== "peca"))
      .reduce((a, i) => a + Number(i[campo] ?? 0) * Number(i.quantidade ?? 1), 0);

  const pecasVendidas = soma("peca", "valor");
  const custoPecas = soma("peca", "custo_unitario");
  const maoDeObra = soma("servico", "valor");
  const totalDespesas = despesas.reduce((a, d) => a + Number(d.valor ?? 0), 0);
  const quantidade = validos.length;

  return {
    faturamento,
    recebido,
    pendente,
    maoDeObra,
    pecasVendidas,
    custoPecas,
    despesas: totalDespesas,
    resultado: faturamento - custoPecas - totalDespesas,
    quantidade,
    ticketMedio: quantidade > 0 ? faturamento / quantidade : 0,
    emOrcamentoValor: fora
      .filter((l) => l.status !== "cancelado" && l.status !== "recusado")
      .reduce((a, l) => a + valorOS(l), 0),
    emOrcamentoQtd: fora.length,
  };
}

/** Variação percentual; null quando não há base válida para comparar. */
export function variacao(atual: number, anterior: number): number | null {
  if (!anterior || anterior <= 0) return null;
  return ((atual - anterior) / anterior) * 100;
}

export type Ranking = { nome: string; quantidade: number; valor: number };

export function rankingServicos(
  lancamentos: OsFinanceira[],
  itens: ItemFinanceiro[],
): Ranking[] {
  const ids = new Set(lancamentos.filter((l) => contaComoReceita(l.status)).map((l) => l.id));
  const mapa = new Map<string, Ranking>();
  for (const item of itens) {
    if (!ids.has(item.lancamento_id) || item.tipo === "peca") continue;
    const nome = item.nome.trim();
    if (!nome) continue;
    const atual = mapa.get(nome) ?? { nome, quantidade: 0, valor: 0 };
    atual.quantidade += Number(item.quantidade ?? 1);
    atual.valor += Number(item.valor ?? 0) * Number(item.quantidade ?? 1);
    mapa.set(nome, atual);
  }
  return [...mapa.values()];
}

export { brl } from "@/lib/utils";
