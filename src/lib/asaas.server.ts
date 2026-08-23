/**
 * Cliente HTTP do Asaas — SERVER ONLY.
 *
 * O sufixo .server garante que este módulo nunca entre no bundle do navegador.
 * A chave de API é lida apenas dentro das funções (nunca no escopo do módulo)
 * e nunca é registrada em logs ou mensagens de erro.
 */

const TIMEOUT_MS = 15_000;

const URL_SANDBOX = "https://api-sandbox.asaas.com/v3";
const URL_PRODUCAO = "https://api.asaas.com/v3";

export type AsaasAmbiente = "sandbox" | "production";

/** Ambiente atual: production se ASAAS_ENV=production, caso contrário sandbox. */
export function asaasAmbiente(): AsaasAmbiente {
  return process.env["ASAAS_ENV"] === "production" ? "production" : "sandbox";
}

export function asaasBaseUrl(): string {
  return asaasAmbiente() === "production" ? URL_PRODUCAO : URL_SANDBOX;
}

/** True somente quando o backend está apontado para o Asaas de produção. */
export function ehProducao(): boolean {
  return asaasAmbiente() === "production";
}

/** True quando a chave do Asaas está configurada no backend. */
export function asaasConfigurado(): boolean {
  return Boolean(process.env["ASAAS_API_KEY"]);
}

/** Token que o Asaas envia no cabeçalho do webhook (validação de origem). */
export function asaasWebhookToken(): string | null {
  return process.env["ASAAS_WEBHOOK_TOKEN"] || null;
}

function chave(): string {
  const valor = process.env["ASAAS_API_KEY"];
  if (!valor) {
    throw new AsaasError(
      "Integração de pagamento não configurada.",
      "config",
      null,
    );
  }
  return valor;
}

export type AsaasErroTipo =
  | "config"
  | "requisicao" // 4xx: dados inválidos, cliente inexistente etc.
  | "servidor" // 5xx
  | "timeout"
  | "rede"
  | "resposta_invalida";

export class AsaasError extends Error {
  readonly tipo: AsaasErroTipo;
  readonly status: number | null;
  readonly detalhes: string[];

  constructor(
    mensagem: string,
    tipo: AsaasErroTipo,
    status: number | null,
    detalhes: string[] = [],
  ) {
    super(mensagem);
    this.name = "AsaasError";
    this.tipo = tipo;
    this.status = status;
    this.detalhes = detalhes;
  }
}

type ErroAsaasApi = { errors?: Array<{ code?: string; description?: string }> };

function mensagemDeErro(corpo: unknown, status: number): {
  mensagem: string;
  detalhes: string[];
} {
  const lista = (corpo as ErroAsaasApi | null)?.errors ?? [];
  const detalhes = lista
    .map((e) => e?.description?.trim())
    .filter((d): d is string => Boolean(d));
  if (detalhes.length) return { mensagem: detalhes.join(" "), detalhes };
  if (status === 401 || status === 403) {
    return { mensagem: "Credenciais de pagamento inválidas.", detalhes: [] };
  }
  if (status === 404) return { mensagem: "Registro não encontrado no Asaas.", detalhes: [] };
  return { mensagem: "Não foi possível concluir a operação de pagamento.", detalhes: [] };
}

type Metodo = "GET" | "POST" | "PUT" | "DELETE";

/**
 * Requisição genérica ao Asaas com tratamento uniforme de 2xx, 4xx, 5xx,
 * timeout e resposta inválida. Nunca loga a chave de API.
 */
export async function asaasRequest<T>(
  metodo: Metodo,
  caminho: string,
  opcoes: { body?: unknown; query?: Record<string, string | number | undefined> } = {},
): Promise<T> {
  const token = chave();
  const url = new URL(`${asaasBaseUrl()}${caminho.startsWith("/") ? caminho : `/${caminho}`}`);
  for (const [k, v] of Object.entries(opcoes.query ?? {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }

  const rotulo = `${metodo} ${caminho}`;
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: {
        access_token: token,
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": "GestorPro",
      },
      ...(opcoes.body === undefined ? {} : { body: JSON.stringify(opcoes.body) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (e) {
    const abortado = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    console.error(
      `[asaas] falha de rede em ${rotulo}: ${abortado ? "timeout" : "conexão"}`,
    );
    throw new AsaasError(
      abortado
        ? "O serviço de pagamento demorou para responder. Tente novamente."
        : "Não foi possível falar com o serviço de pagamento.",
      abortado ? "timeout" : "rede",
      null,
    );
  }

  const texto = await resposta.text();
  let corpo: unknown = null;
  if (texto.trim()) {
    try {
      corpo = JSON.parse(texto);
    } catch {
      console.error(`[asaas] resposta não-JSON em ${rotulo} (status ${resposta.status})`);
      throw new AsaasError(
        "Resposta inválida do serviço de pagamento.",
        "resposta_invalida",
        resposta.status,
      );
    }
  }

  if (resposta.ok) return (corpo ?? {}) as T;

  if (resposta.status >= 500) {
    console.error(`[asaas] erro ${resposta.status} em ${rotulo}`);
    throw new AsaasError(
      "O serviço de pagamento está indisponível no momento.",
      "servidor",
      resposta.status,
    );
  }

  const { mensagem, detalhes } = mensagemDeErro(corpo, resposta.status);
  console.error(`[asaas] erro ${resposta.status} em ${rotulo}: ${mensagem}`);
  throw new AsaasError(mensagem, "requisicao", resposta.status, detalhes);
}

export const asaasGet = <T>(caminho: string, query?: Record<string, string | number | undefined>) =>
  asaasRequest<T>("GET", caminho, query ? { query } : {});

export const asaasPost = <T>(caminho: string, body: unknown) =>
  asaasRequest<T>("POST", caminho, { body });

export const asaasPut = <T>(caminho: string, body: unknown) =>
  asaasRequest<T>("PUT", caminho, { body });

export const asaasDelete = <T>(caminho: string) => asaasRequest<T>("DELETE", caminho);
