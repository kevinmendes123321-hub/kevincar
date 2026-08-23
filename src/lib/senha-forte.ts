import { z } from "zod";

export type RequisitoSenha = {
  id: string;
  label: string;
  ok: boolean;
};

const SENHAS_COMUNS = [
  "password",
  "passw0rd",
  "senha",
  "senha123",
  "senha1234",
  "admin",
  "admin123",
  "administrador",
  "123456",
  "1234567",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty",
  "qwerty123",
  "qwertyui",
  "abc123",
  "abcd1234",
  "iloveyou",
  "welcome",
  "letmein",
  "master",
  "gestorpro",
  "gestor123",
];

const SEQUENCIAS_BASE = [
  "0123456789",
  "abcdefghijklmnopqrstuvwxyz",
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
];

/** Detecta trechos sequenciais (crescentes ou decrescentes) de 4+ caracteres. */
export function temSequenciaObvia(senha: string): boolean {
  const s = senha.toLowerCase();
  for (const base of SEQUENCIAS_BASE) {
    const invertida = base.split("").reverse().join("");
    for (const fonte of [base, invertida]) {
      for (let i = 0; i + 4 <= fonte.length; i += 1) {
        if (s.includes(fonte.slice(i, i + 4))) return true;
      }
    }
  }
  return false;
}

/** Detecta 3 ou mais caracteres iguais em sequência (ex.: aaa, 111). */
export function temRepeticaoExcessiva(senha: string): boolean {
  return /(.)\1{2,}/.test(senha);
}

export function ehSenhaComum(senha: string): boolean {
  const s = senha.toLowerCase().trim();
  return SENHAS_COMUNS.some((comum) => s === comum || s.includes(comum));
}

/** Lista de requisitos avaliados para a senha informada. */
export function avaliarSenha(senha: string): RequisitoSenha[] {
  return [
    { id: "min", label: "Mínimo de 8 caracteres", ok: senha.length >= 8 },
    { id: "maiuscula", label: "Pelo menos 1 letra maiúscula", ok: /[A-Z]/.test(senha) },
    { id: "minuscula", label: "Pelo menos 1 letra minúscula", ok: /[a-z]/.test(senha) },
    { id: "numero", label: "Pelo menos 1 número", ok: /[0-9]/.test(senha) },
    {
      id: "especial",
      label: "Pelo menos 1 caractere especial",
      ok: /[^A-Za-z0-9]/.test(senha),
    },
    {
      id: "sequencia",
      label: "Sem sequências óbvias (12345678, abcdefgh, qwerty)",
      ok: senha.length > 0 && !temSequenciaObvia(senha),
    },
    {
      id: "repeticao",
      label: "Sem caracteres repetidos (11111111, aaaaaaaa)",
      ok: senha.length > 0 && !temRepeticaoExcessiva(senha),
    },
    {
      id: "comum",
      label: "Sem senhas comuns (password, senha123, admin123)",
      ok: senha.length > 0 && !ehSenhaComum(senha),
    },
  ];
}

export function senhaValida(senha: string): boolean {
  return avaliarSenha(senha).every((r) => r.ok);
}

/** Primeira mensagem de erro da senha, ou null quando está válida. */
export function erroSenha(senha: string): string | null {
  const faltando = avaliarSenha(senha).filter((r) => !r.ok);
  if (faltando.length === 0) return null;
  return `A senha ainda não atende: ${faltando.map((r) => r.label.toLowerCase()).join("; ")}.`;
}

export const SENHA_FRACA = "A senha não atende aos requisitos mínimos de segurança.";
export const SENHAS_DIFERENTES = "As senhas não conferem.";

/** Schema reutilizável no servidor (não pode ser burlado pelo navegador). */
export const senhaForteSchema = z
  .string()
  .min(8, "Mínimo de 8 caracteres")
  .max(72, "A senha pode ter no máximo 72 caracteres")
  .refine((v) => /[A-Z]/.test(v), "Pelo menos 1 letra maiúscula")
  .refine((v) => /[a-z]/.test(v), "Pelo menos 1 letra minúscula")
  .refine((v) => /[0-9]/.test(v), "Pelo menos 1 número")
  .refine((v) => /[^A-Za-z0-9]/.test(v), "Pelo menos 1 caractere especial")
  .refine((v) => !temSequenciaObvia(v), "Não use sequências óbvias")
  .refine((v) => !temRepeticaoExcessiva(v), "Não use caracteres repetidos")
  .refine((v) => !ehSenhaComum(v), "Não use senhas comuns");
