import { z } from "zod";

import { senhaForteSchema } from "@/lib/senha-forte";

export const novaSenhaSchema = z
  .object({
    senha: senhaForteSchema,
    confirmar: senhaForteSchema,
  })
  .refine((v) => v.senha === v.confirmar, {
    message: "As senhas não conferem.",
    path: ["confirmar"],
  });

export const parseNovaSenha = (d: unknown) => novaSenhaSchema.parse(d);
