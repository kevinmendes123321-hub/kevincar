import { z } from "zod";

export type ConfigPublica = {
  taxa_ate_18: number;
  taxa_18_22: number;
  taxa_22_00: number;
  taxa_00_03: number;
  km_incluido: number;
  valor_km_adicional: number;
  oficina_lat: number | null;
  oficina_lng: number | null;
  pix_chave: string | null;
  pix_nome: string | null;
  whatsapp_oficina: string | null;
};

const respostaSchema = z.enum(["sim", "nao", "nao_sei"]).optional();

const chamadoSchema = z.object({
  nome: z.string().trim().min(3).max(120),
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 10 || v.length === 11, "Informe um WhatsApp válido com DDD."),
  veiculo: z.string().trim().min(1).max(60),
  modelo: z.string().trim().max(60).optional(),
  ano: z.string().trim().max(10).optional(),
  placa: z.string().trim().max(10).optional(),
  endereco: z.string().trim().min(5).max(300),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  descricao: z.string().trim().min(5).max(1000),
  painel_acende: respostaSchema,
  motor_gira: respostaSchema,
  pegou_e_morreu: respostaSchema,
  luz_injecao: respostaSchema,
  suspeita_bateria: respostaSchema,
  aceite_termos: z.literal(true),
  foto_base64: z.string().max(8_000_000).optional(),
});

function faixaTaxa(cfg: ConfigPublica, agora: Date): number {
  const hora = (agora.getUTCHours() + 21) % 24;
  if (hora >= 22) return Number(cfg.taxa_22_00);
  if (hora >= 18) return Number(cfg.taxa_18_22);
  if (hora < 3) return Number(cfg.taxa_00_03);
  return Number(cfg.taxa_ate_18);
}

export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const earthRadiusKm = 6371;
  const radians = (value: number) => (value * Math.PI) / 180;
  const latitudeDelta = radians(bLat - aLat);
  const longitudeDelta = radians(bLng - aLng);
  const h =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(aLat)) * Math.cos(radians(bLat)) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
}

export function calcularTaxa(cfg: ConfigPublica, distanciaKm: number | null, agora: Date) {
  const base = faixaTaxa(cfg, agora);
  const km = distanciaKm ?? 0;
  const extra = Math.max(0, km - Number(cfg.km_incluido)) * Number(cfg.valor_km_adicional);
  return Math.round((base + extra) * 100) / 100;
}

export const camposPublicos =
  "id, token_publico, nome, whatsapp, veiculo, modelo, ano, placa, endereco, lat, lng, distancia_km, descricao, painel_acende, motor_gira, pegou_e_morreu, luz_injecao, suspeita_bateria, taxa, status, status_pagamento, created_at";

export const parseChamado = (input: unknown) => chamadoSchema.parse(input);

export const parseCoordenadas = (input: unknown) =>
  z
    .object({
      lat: z.number().min(-90).max(90).nullable().optional(),
      lng: z.number().min(-180).max(180).nullable().optional(),
    })
    .parse(input);

export const parseToken = (input: unknown) => z.object({ token: z.string().uuid() }).parse(input);

export const parseComprovante = (input: unknown) =>
  z
    .object({ token: z.string().uuid(), arquivo_base64: z.string().max(8_000_000) })
    .parse(input);

export const parseStatus = (input: unknown) =>
  z
    .object({
      id: z.string().uuid(),
      status: z.enum([
        "aguardando_whatsapp",
        "aguardando_pagamento",
        "novo",
        "aceito",
        "a_caminho",
        "cheguei",
        "finalizado",
        "recusado",
        "cancelado",
      ]),
    })
    .parse(input);

export const parsePagamento = (input: unknown) =>
  z.object({ id: z.string().uuid(), pago: z.boolean() }).parse(input);

export const parseId = (input: unknown) => z.object({ id: z.string().uuid() }).parse(input);

export const parseConfig = (input: unknown) =>
  z
    .object({
      id: z.string().uuid(),
      taxa_ate_18: z.number().min(0).max(10000),
      taxa_18_22: z.number().min(0).max(10000),
      taxa_22_00: z.number().min(0).max(10000),
      taxa_00_03: z.number().min(0).max(10000),
      km_incluido: z.number().min(0).max(1000),
      valor_km_adicional: z.number().min(0).max(1000),
      oficina_lat: z.number().min(-90).max(90).nullable(),
      oficina_lng: z.number().min(-180).max(180).nullable(),
      pix_chave: z.string().max(200).nullable(),
      pix_nome: z.string().max(120).nullable(),
      whatsapp_oficina: z
        .string()
        .max(25)
        .nullable()
        .transform((v) => (v ? v.replace(/\D/g, "").slice(0, 11) || null : null)),
    })
    .parse(input);