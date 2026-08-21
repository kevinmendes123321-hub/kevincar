import { z } from "zod";

/** Campos da OS que podem sair para o cliente. Nunca inclua custo, lucro ou ids internos. */
export const camposPublicosOS =
  "numero, data, status, veiculo, placa, valor, valor_scanner, desconto, aprovacao_status, aprovacao_em, aprovacao_motivo, link_ativo, cliente_id, organization_id, id";

export const parseTokenOS = (input: unknown) =>
  z.object({ token: z.string().uuid() }).parse(input);

export const parseDecisao = (input: unknown) =>
  z
    .object({
      token: z.string().uuid(),
      decisao: z.enum(["aprovado", "recusado"]),
      motivo: z.string().trim().max(500).optional(),
    })
    .parse(input);

/** Status em que o cliente ainda pode decidir sobre o orçamento. */
export const STATUS_DECIDIVEIS = ["orcamento", "aguardando_aprovacao"];

export type ItemPublico = {
  nome: string;
  tipo: string;
  quantidade: number;
  valor: number;
};

export type FotoPublica = {
  id: string;
  url: string;
  legenda: string | null;
  etapa: string;
};

export type OSPublica = {
  empresa: string;
  numero: number | null;
  data: string;
  status: string;
  cliente: string | null;
  item: string | null;
  placa: string | null;
  itens: ItemPublico[];
  scanner: number;
  desconto: number;
  total: number;
  aprovacao_status: string | null;
  aprovacao_em: string | null;
  aprovacao_motivo: string | null;
  pode_decidir: boolean;
  fotos: FotoPublica[];
};
