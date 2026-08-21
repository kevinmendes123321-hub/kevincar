import { z } from "zod";

import { CNPJ_INVALIDO, somenteDigitos } from "@/lib/cnpj";

export const SEGMENTOS = [
  { value: "mecanica", label: "Mecânica de carros" },
  { value: "autoeletrica", label: "Autoelétrica" },
  { value: "moto", label: "Oficina de motos" },
  { value: "bicicletaria", label: "Bicicletaria" },
  { value: "caminhoes", label: "Caminhões / Diesel" },
  { value: "funilaria", label: "Funilaria e pintura" },
  { value: "centro", label: "Centro automotivo" },
  { value: "ar", label: "Ar-condicionado automotivo" },
  { value: "outro", label: "Outro" },
] as const;

export const DIAS_TESTE = 3;

export const registroSchema = z.object({
  nome: z.string().trim().min(2, "Informe seu nome completo"),
  email: z.string().trim().email("E-mail inválido"),
  senha: z.string().min(6, "A senha precisa ter ao menos 6 caracteres"),
  empresa: z.string().trim().min(2, "Informe o nome da empresa"),
  cnpj: z
    .string()
    .trim()
    .max(30)
    .nullish()
    .refine((v) => {
      const d = somenteDigitos(v);
      return d.length === 0 || d.length === 14;
    }, CNPJ_INVALIDO),
  telefone: z.string().trim().max(30).nullish(),
  segmento: z.string().trim().min(1, "Selecione o segmento"),
  segmento_outro: z.string().trim().max(80).nullish(),
});

export type RegistroOficina = z.infer<typeof registroSchema>;

export const parseRegistro = (d: unknown) => registroSchema.parse(d);
