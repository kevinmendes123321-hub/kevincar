/**
 * Origem de leitura das ordens de serviço.
 *
 * Quem tem "financeiro.ver" lê as tabelas completas (com valores e custos).
 * Quem não tem lê as visões operacionais, que não expõem valor, desconto,
 * custo, scanner nem forma de pagamento — inclusive em chamadas diretas à API,
 * porque a restrição está nas policies do banco.
 */
export const TABELA_OS = "lancamentos" as const;
export const VIEW_OS = "os_operacional" as const;
export const TABELA_OS_ITENS = "lancamento_itens" as const;
export const VIEW_OS_ITENS = "os_itens_operacional" as const;

export function origemOS(podeFinanceiro: boolean) {
  return podeFinanceiro ? TABELA_OS : VIEW_OS;
}

export function origemOSItens(podeFinanceiro: boolean) {
  return podeFinanceiro ? TABELA_OS_ITENS : VIEW_OS_ITENS;
}

/** Campos financeiros neutros para telas que compartilham o mesmo tipo. */
export function completarOS<T extends Record<string, unknown>>(linhas: T[]) {
  return linhas.map((l) => ({
    valor: 0,
    desconto: 0,
    valor_scanner: 0,
    forma_pagamento: null,
    ...l,
  }));
}

export function completarItens<T extends Record<string, unknown>>(linhas: T[]) {
  return linhas.map((i) => ({ valor: 0, custo_unitario: 0, ...i }));
}
