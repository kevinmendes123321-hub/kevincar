import { z } from "zod";

import { CNPJ_INVALIDO, somenteDigitos } from "@/lib/cnpj";

const cnpjOpcional = z
  .string()
  .trim()
  .max(30)
  .nullish()
  .refine((v) => {
    const d = somenteDigitos(v);
    return d.length === 0 || d.length === 14;
  }, CNPJ_INVALIDO);

export const PLANOS = ["basico", "profissional", "premium"] as const;
export const STATUS = ["teste", "ativa", "vencida", "suspensa", "cancelada"] as const;

export type Plano = (typeof PLANOS)[number];
export type StatusAssinatura = (typeof STATUS)[number];

export const planoLabel: Record<Plano, string> = {
  basico: "Básico",
  profissional: "Profissional",
  premium: "Premium",
};

export const statusLabel: Record<StatusAssinatura, string> = {
  teste: "Teste",
  ativa: "Ativa",
  vencida: "Vencida",
  suspensa: "Suspensa",
  cancelada: "Cancelada",
};

export const statusClasse: Record<StatusAssinatura, string> = {
  ativa: "bg-success/15 text-success",
  teste: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  vencida: "bg-destructive/15 text-destructive",
  suspensa: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  cancelada: "bg-muted text-muted-foreground",
};

const dataOpcional = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .nullable()
  .optional();

export const novoAssinanteSchema = z.object({
  nome: z.string().trim().min(2, "Informe o nome da oficina"),
  responsavel: z.string().trim().nullish(),
  telefone: z.string().trim().nullish(),
  email: z.string().trim().email("E-mail inválido").nullish().or(z.literal("")),
  cnpj: cnpjOpcional,
  plano: z.enum(PLANOS).default("basico"),
  status: z.enum(STATUS).default("teste"),
  valor_mensal: z.coerce.number().min(0).default(0),
  data_vencimento: dataOpcional,
  teste_fim: dataOpcional,
});

export const editarAssinaturaSchema = z.object({
  organization_id: z.string().uuid(),
  nome: z.string().trim().min(2).optional(),
  responsavel: z.string().trim().nullish(),
  telefone: z.string().trim().nullish(),
  email: z.string().trim().nullish(),
  cnpj: cnpjOpcional,
  plano: z.enum(PLANOS).optional(),
  status: z.enum(STATUS).optional(),
  valor_mensal: z.coerce.number().min(0).optional(),
  data_vencimento: dataOpcional,
  proxima_cobranca: dataOpcional,
  teste_fim: dataOpcional,
  observacoes: z.string().trim().nullish(),
});

export const acaoSchema = z.object({
  organization_id: z.string().uuid(),
  acao: z.enum(["ativar", "suspender", "cancelar", "renovar"]),
  meses: z.coerce.number().int().min(1).max(24).default(1),
});

export const orgIdSchema = z.object({ organization_id: z.string().uuid() });

export const arquivarSchema = z.object({
  organization_id: z.string().uuid(),
  arquivar: z.boolean().default(true),
});

export const pagamentoSchema = z.object({
  organization_id: z.string().uuid(),
  valor: z.coerce.number().min(0.01, "Informe o valor recebido"),
  data_pagamento: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
  forma: z.string().trim().max(40).nullish(),
  observacao: z.string().trim().max(500).nullish(),
});

export type NovoAssinante = z.infer<typeof novoAssinanteSchema>;
export type EditarAssinatura = z.infer<typeof editarAssinaturaSchema>;
export type AcaoAssinatura = z.infer<typeof acaoSchema>;

export const parseNovoAssinante = (d: unknown) => novoAssinanteSchema.parse(d);
export const parseEditarAssinatura = (d: unknown) => editarAssinaturaSchema.parse(d);
export const parseAcao = (d: unknown) => acaoSchema.parse(d);
export const parseOrgId = (d: unknown) => orgIdSchema.parse(d);
export const parseArquivar = (d: unknown) => arquivarSchema.parse(d);
export const parsePagamento = (d: unknown) => pagamentoSchema.parse(d);


export function somarMeses(base: Date, meses: number) {
  const d = new Date(base.getTime());
  d.setMonth(d.getMonth() + meses);
  return d.toISOString().slice(0, 10);
}

export const acaoLabel: Record<string, string> = {
  criar: "Assinatura criada",
  ativar: "Assinatura ativada",
  suspender: "Assinatura suspensa",
  cancelar: "Assinatura cancelada",
  renovar: "Assinatura renovada",
  editar: "Assinatura editada",
  arquivar: "Assinante arquivado",
  restaurar: "Assinante restaurado",
  pagamento: "Pagamento registrado",
};

