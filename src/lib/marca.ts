/**
 * Identidade da plataforma (Gestor Pro).
 *
 * Isto é a marca do SISTEMA, nunca o nome comercial da organização/cliente.
 * Dados da oficina (nome, logo, telefone, endereço) continuam vindo do banco.
 */

export const MARCA = {
  nome: "Gestor Pro",
  slogan: "Seu negócio mais organizado, simples e lucrativo.",
  descricaoCurta: "Sistema de gestão de serviços: clientes, itens, ordens de serviço e financeiro.",
  /** prefixo das chaves de localStorage */
  storagePrefix: "gestorpro:",
  /** prefixo dos caches do PWA */
  cachePrefix: "gestorpro-",
} as const;

/** prefixos antigos, mantidos apenas para migração/limpeza segura */
export const PREFIXOS_ANTIGOS = {
  storage: "kevincar:",
  cache: "kevincar-",
} as const;

export const chaveStorage = (nome: string) => `${MARCA.storagePrefix}${nome}`;
export const chaveStorageAntiga = (nome: string) => `${PREFIXOS_ANTIGOS.storage}${nome}`;

/**
 * Lê uma preferência já migrando a chave antiga (kevincar:) para a nova, sem perder o valor.
 */
export function lerPreferencia(nome: string): string | null {
  if (typeof localStorage === "undefined") return null;
  const nova = chaveStorage(nome);
  const atual = localStorage.getItem(nova);
  if (atual !== null) return atual;
  const antiga = localStorage.getItem(chaveStorageAntiga(nome));
  if (antiga !== null) {
    try {
      localStorage.setItem(nova, antiga);
      localStorage.removeItem(chaveStorageAntiga(nome));
    } catch {
      /* storage cheio/bloqueado: mantém o valor antigo */
    }
    return antiga;
  }
  return null;
}

export function gravarPreferencia(nome: string, valor: string) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(chaveStorage(nome), valor);
    localStorage.removeItem(chaveStorageAntiga(nome));
  } catch {
    /* ignora */
  }
}

export function removerPreferencia(nome: string) {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(chaveStorage(nome));
    localStorage.removeItem(chaveStorageAntiga(nome));
  } catch {
    /* ignora */
  }
}
