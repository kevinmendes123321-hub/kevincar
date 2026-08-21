import { z } from "zod";

export const parseTokenAgenda = (input: unknown) =>
  z.object({ token: z.string().uuid() }).parse(input);

export const parseRespostaAgenda = (input: unknown) =>
  z
    .object({
      token: z.string().uuid(),
      acao: z.enum(["confirmar", "cancelar"]),
    })
    .parse(input);

/** Campos do agendamento que podem sair para o cliente. Nunca ids internos de outras tabelas. */
export const camposPublicosAgenda =
  "id, organization_id, cliente_id, servico_id, veiculo_id, titulo, inicio, fim, status, observacao, sinal_solicitado, sinal_valor, sinal_status";

export type AgendaPublica = {
  empresa: string;
  telefone_empresa: string | null;
  cliente: string | null;
  titulo: string;
  servico: string | null;
  item: string | null;
  inicio: string;
  fim: string;
  status: string;
  observacao: string | null;
  sinal_solicitado: boolean;
  sinal_valor: number;
  sinal_status: string;
  pode_confirmar: boolean;
  pode_cancelar: boolean;
  limite_cancelamento_horas: number;
};
