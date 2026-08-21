/**
 * Regras de assinatura com o Asaas — SERVER ONLY.
 * Toda comunicação com o Asaas passa pelo cliente de asaas.server.ts.
 */
import { AsaasError, asaasConfigurado, asaasGet, asaasPost } from "@/lib/asaas.server";
import { descricaoDoPlano, valorDoPlano } from "@/lib/precos.server";
import type { Plano } from "@/lib/planos";

export type OrganizacaoCobranca = {
  id: string;
  nome: string;
  responsavel: string | null;
  email: string | null;
  telefone: string | null;
  cnpj_digitos: string | null;
  cpf_digitos: string | null;
};

type AsaasCustomer = { id: string; name?: string; cpfCnpj?: string; deleted?: boolean };
type AsaasLista<T> = { data?: T[] };
type AsaasCheckout = { id: string; link?: string; status?: string };

export function exigirAsaasConfigurado() {
  if (!asaasConfigurado()) {
    throw new Error("Pagamento indisponível no momento. Tente novamente mais tarde.");
  }
}

/** CPF/CNPJ da organização (somente dígitos), obrigatório para cobrar. */
export function documentoDaOrg(org: OrganizacaoCobranca): string {
  const doc = (org.cnpj_digitos || org.cpf_digitos || "").replace(/\D/g, "");
  if (doc.length !== 11 && doc.length !== 14) {
    throw new Error(
      "Cadastre um CPF ou CNPJ válido no cadastro da empresa antes de assinar.",
    );
  }
  return doc;
}

export function dadosDoPagador(org: OrganizacaoCobranca) {
  const email = (org.email ?? "").trim();
  if (!email) throw new Error("Cadastre um e-mail no cadastro da empresa antes de assinar.");
  const telefone = (org.telefone ?? "").replace(/\D/g, "");
  return {
    name: (org.responsavel?.trim() || org.nome.trim()).slice(0, 100),
    cpfCnpj: documentoDaOrg(org),
    email,
    ...(telefone ? { phone: telefone } : {}),
  };
}

/**
 * Garante um customer no Asaas para a organização, sem duplicar:
 * 1. reaproveita o provedor_cliente_id já salvo (confirmando no Asaas);
 * 2. procura por CPF/CNPJ na conta Asaas;
 * 3. só então cria um novo customer.
 */
export async function garantirClienteAsaas(
  org: OrganizacaoCobranca,
  clienteSalvo: string | null,
): Promise<string> {
  const pagador = dadosDoPagador(org);

  if (clienteSalvo) {
    try {
      const atual = await asaasGet<AsaasCustomer>(`/customers/${clienteSalvo}`);
      if (atual?.id && !atual.deleted) return atual.id;
    } catch (e) {
      // 404 = cliente removido no Asaas; qualquer outro erro deve subir.
      if (!(e instanceof AsaasError) || e.status !== 404) throw e;
    }
  }

  const busca = await asaasGet<AsaasLista<AsaasCustomer>>("/customers", {
    cpfCnpj: pagador.cpfCnpj,
    limit: 1,
  });
  const existente = (busca.data ?? []).find((c) => c?.id && !c.deleted);
  if (existente) return existente.id;

  const criado = await asaasPost<AsaasCustomer>("/customers", {
    ...pagador,
    externalReference: org.id,
    notificationDisabled: false,
  });
  if (!criado?.id) throw new Error("Não foi possível criar o cadastro de cobrança.");
  return criado.id;
}

// 1x1 px transparente — o Asaas exige uma imagem no item do checkout.
const IMAGEM_ITEM =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

function hojeIso() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Cria o checkout hospedado recorrente (mensal) e devolve apenas a URL segura.
 * O valor NUNCA vem do frontend: é resolvido por valorDoPlano().
 */
export async function criarCheckoutRecorrente(entrada: {
  org: OrganizacaoCobranca;
  plano: Plano;
  origem: string;
}): Promise<string> {
  const { org, plano, origem } = entrada;
  const valor = valorDoPlano(plano);
  const pagador = dadosDoPagador(org);

  const checkout = await asaasPost<AsaasCheckout>("/checkouts", {
    billingTypes: ["CREDIT_CARD"],
    chargeTypes: ["RECURRENT"],
    minutesToExpire: 60,
    externalReference: org.id,
    callback: {
      successUrl: `${origem}/plano?checkout=sucesso`,
      cancelUrl: `${origem}/plano?checkout=cancelado`,
      expiredUrl: `${origem}/plano?checkout=expirado`,
    },
    items: [
      {
        name: `Plano ${plano === "basico" ? "Básico" : plano === "premium" ? "Premium" : "Profissional"}`.slice(0, 30),
        description: descricaoDoPlano(plano).slice(0, 150),
        quantity: 1,
        value: valor,
        imageBase64: IMAGEM_ITEM,
        externalReference: `${org.id}:${plano}`,
      },
    ],
    customerData: pagador,
    subscription: { cycle: "MONTHLY", nextDueDate: hojeIso() },
  });

  if (!checkout?.link) {
    throw new Error("Não foi possível abrir a página de pagamento. Tente novamente.");
  }
  return checkout.link;
}
