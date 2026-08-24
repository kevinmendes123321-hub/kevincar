/**
 * Regras de assinatura com o Asaas — SERVER ONLY.
 * Toda comunicação com o Asaas passa pelo cliente de asaas.server.ts.
 */
import { AsaasError, asaasConfigurado, asaasGet, asaasPost } from "@/lib/asaas.server";
import { digitos, validarCobranca } from "@/lib/cobranca";
import { descricaoDoPlano, valorDoPlano } from "@/lib/precos.server";
export function exigirAsaasConfigurado() {
    if (!asaasConfigurado()) {
        throw new Error("Pagamento indisponível no momento. Tente novamente mais tarde.");
    }
}
/** Converte a organização no formato de validação dos dados de cobrança. */
export function cobrancaDaOrg(org) {
    return {
        responsavel: org.responsavel ?? "",
        documento: org.cnpj_digitos || org.cpf_digitos || "",
        email: org.email ?? "",
        telefone: org.telefone ?? "",
        cep: org.cep ?? "",
        endereco: org.endereco ?? "",
        endereco_numero: org.endereco_numero ?? "",
        endereco_complemento: org.endereco_complemento ?? "",
        bairro: org.bairro ?? "",
        cidade: org.cidade ?? "",
        uf: org.uf ?? "",
    };
}
/**
 * Dados do pagador exigidos pelo Asaas em produção (nome completo, documento
 * válido e endereço completo). Erros voltam em português, antes de qualquer
 * chamada externa.
 */
/**
 * Dados do pagador para o Asaas.
 * No PIX, o endereço não é obrigatório para a criação do cliente no Asaas,
 * mas se existir no banco, nós enviamos.
 */
export function dadosDoPagador(org, exigeEndereco = true) {
    const d = cobrancaDaOrg(org);
    // Validação básica sempre necessária
    const errosBasicos = [];
    if (!d.responsavel.trim())
        errosBasicos.push("Nome completo");
    if (!d.documento)
        errosBasicos.push("CPF ou CNPJ");
    if (!d.email.trim())
        errosBasicos.push("E-mail");
    if (!d.telefone)
        errosBasicos.push("Telefone");
    if (errosBasicos.length) {
        throw new Error(`Dados obrigatórios faltando: ${errosBasicos.join(", ")}`);
    }
    // Validação de endereço apenas se exigido (ex: Cartão)
    if (exigeEndereco) {
        const errosEnd = Object.values(validarCobranca(d));
        if (errosEnd.length) {
            throw new Error(`Dados de cobrança incompletos: ${errosEnd.join(" ")}`);
        }
    }
    return {
        name: d.responsavel.trim().slice(0, 100),
        cpfCnpj: digitos(d.documento),
        email: d.email.trim(),
        phone: digitos(d.telefone),
        mobilePhone: digitos(d.telefone),
        postalCode: digitos(d.cep) || undefined,
        address: d.endereco.trim().slice(0, 120) || undefined,
        addressNumber: d.endereco_numero.trim().slice(0, 20) || undefined,
        complement: d.endereco_complemento.trim().slice(0, 60) || undefined,
        province: d.bairro.trim().slice(0, 60) || undefined,
        city: d.cidade.trim().slice(0, 60) || undefined,
        state: d.uf.trim().toUpperCase() || undefined,
    };
}
/**
 * Garante um customer no Asaas para a organização, sem duplicar:
 * 1. reaproveita o provedor_cliente_id já salvo (confirmando no Asaas);
 * 2. procura por CPF/CNPJ na conta Asaas;
 * 3. só então cria um novo customer.
 */
export async function garantirClienteAsaas(org, clienteSalvo, exigeEndereco = true) {
    const pagador = dadosDoPagador(org, exigeEndereco);
    if (clienteSalvo) {
        try {
            const atual = await asaasGet(`/customers/${clienteSalvo}`);
            if (atual?.id && !atual.deleted) {
                // mantém nome/documento/endereço em dia no Asaas
                await asaasPost(`/customers/${atual.id}`, {
                    ...pagador,
                    externalReference: org.id,
                });
                return atual.id;
            }
        }
        catch (e) {
            // 404 = cliente removido no Asaas; qualquer outro erro deve subir.
            if (!(e instanceof AsaasError) || e.status !== 404)
                throw e;
        }
    }
    const busca = await asaasGet("/customers", {
        cpfCnpj: pagador.cpfCnpj,
        limit: 1,
    });
    const existente = (busca.data ?? []).find((c) => c?.id && !c.deleted);
    if (existente) {
        await asaasPost(`/customers/${existente.id}`, {
            ...pagador,
            externalReference: org.id,
        });
        return existente.id;
    }
    const criado = await asaasPost("/customers", {
        ...pagador,
        externalReference: org.id,
        notificationDisabled: false,
    });
    if (!criado?.id)
        throw new Error("Não foi possível criar o cadastro de cobrança.");
    return criado.id;
}
// 1x1 px transparente — o Asaas exige uma imagem no item do checkout.
const IMAGEM_ITEM = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
function hojeIso() {
    return new Date().toISOString().slice(0, 10);
}
/**
 * Cria o checkout hospedado recorrente (mensal) e devolve apenas a URL segura.
 * O valor NUNCA vem do frontend: é resolvido por valorDoPlano().
 */
export async function criarCheckoutRecorrente(entrada) {
    const { org, plano, origem, clienteAsaas } = entrada;
    const valor = valorDoPlano(plano);
    const pagador = dadosDoPagador(org, false); // Pix não exige endereço no Asaas
    const checkout = await asaasPost("/checkouts", {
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
        // Com customer já cadastrado o Asaas reaproveita o cadastro; sem ele,
        // envia os dados do pagador (que já carregam o externalReference).
        ...(clienteAsaas
            ? { customer: clienteAsaas }
            : { customerData: { ...pagador, externalReference: org.id } }),
        subscription: {
            cycle: "MONTHLY",
            nextDueDate: hojeIso(),
            externalReference: `${org.id}:${plano}`,
            description: descricaoDoPlano(plano).slice(0, 500),
        },
    });
    if (!checkout?.link) {
        throw new Error("Não foi possível abrir a página de pagamento. Tente novamente.");
    }
    return checkout.link;
}
/**
 * Assinatura mensal via Pix (POST /subscriptions).
 *
 * O Asaas gera automaticamente uma nova cobrança Pix a cada mês, mas NÃO
 * debita sozinho: o cliente paga cada QR Code. O valor NUNCA vem do frontend.
 * Retorna o id da assinatura (para conciliação/webhook) e a URL da fatura.
 */
export async function criarAssinaturaPix(entrada) {
    const { org, plano, clienteAsaas, origem } = entrada;
    const valor = valorDoPlano(plano);
    dadosDoPagador(org, false); // valida sem exigir endereço
    const assinatura = await asaasPost("/subscriptions", {
        customer: clienteAsaas,
        billingType: "PIX",
        cycle: "MONTHLY",
        value: valor,
        nextDueDate: hojeIso(),
        description: descricaoDoPlano(plano).slice(0, 500),
        externalReference: `${org.id}:${plano}`,
        callback: {
            successUrl: `${origem}/plano?checkout=sucesso`,
            autoRedirect: true,
        },
    });
    if (!assinatura?.id) {
        throw new Error("Não foi possível criar a assinatura Pix. Tente novamente.");
    }
    // Primeira cobrança gerada pela assinatura — é nela que fica o QR Code.
    let url = "";
    try {
        const cobrancas = await asaasGet(`/subscriptions/${assinatura.id}/payments`, { limit: 1 });
        url = (cobrancas.data ?? []).find((c) => c?.invoiceUrl)?.invoiceUrl ?? "";
    }
    catch {
        url = "";
    }
    return { assinaturaId: assinatura.id, url };
}
/**
 * Processa o pagamento recorrente via cartão de crédito (Checkout Transparente).
 */
export async function processarPagamentoCartao(entrada) {
    const { org, plano, clienteAsaas, cartao, origem } = entrada;
    const valor = valorDoPlano(plano);
    const pagador = dadosDoPagador(org);
    const payload = {
        customer: clienteAsaas,
        billingType: "CREDIT_CARD",
        cycle: "MONTHLY",
        value: valor,
        nextDueDate: hojeIso(),
        description: descricaoDoPlano(plano).slice(0, 500),
        externalReference: `${org.id}:${plano}`,
        creditCard: {
            holderName: cartao.holderName,
            number: cartao.number,
            expiryMonth: cartao.expiryMonth,
            expiryYear: cartao.expiryYear,
            ccv: cartao.ccv,
        },
        creditCardHolderInfo: {
            name: pagador.name,
            email: pagador.email,
            cpfCnpj: pagador.cpfCnpj,
            postalCode: (cartao.cep || pagador.postalCode || "").replace(/\D/g, ""),
            addressNumber: cartao.addressNumber || pagador.addressNumber,
            addressComplement: pagador.complement || null,
            address: cartao.endereco || pagador.address,
            province: cartao.bairro || pagador.province,
            city: cartao.cidade || pagador.city,
            state: cartao.uf || pagador.state,
            phone: (cartao.phone || pagador.mobilePhone || "").replace(/\D/g, ""),
            mobilePhone: (cartao.phone || pagador.mobilePhone || "").replace(/\D/g, ""),
        },
    };
    const assinatura = await asaasPost("/subscriptions", payload);
    if (!assinatura?.id) {
        throw new Error("Não foi possível processar a assinatura do cartão.");
    }
    return { assinaturaId: assinatura.id, status: assinatura.status };
}
