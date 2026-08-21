import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { exigirRecurso } from "@/lib/plano.server";

type Ctx = { supabase: any; userId: string };

function limpar(msg: string) {
  // mensagens vindas do RAISE EXCEPTION do banco já são amigáveis
  return msg.replace(/^.*?(Estoque insuficiente|Sem permissão|Sem permissao)/i, "$1");
}

/**
 * Reconcilia o estoque de uma OS inteira (baixa ou estorno).
 * Toda a lógica roda na função transacional do banco, com lock nos produtos:
 * validação de saldo, gravação das movimentações e atualização do saldo
 * acontecem na mesma transação.
 */
export const reconciliarEstoqueOS = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { lancamentoId: string; forcarZero?: boolean }) => {
    if (!input?.lancamentoId) throw new Error("Ordem de serviço não informada");
    return input;
  })
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    const { error } = await ctx.supabase.rpc("reconciliar_estoque_os", {
      _lancamento_id: data.lancamentoId,
      _forcar_zero: data.forcarZero ?? false,
    });
    if (error) throw new Error(limpar(error.message));
    return { ok: true };
  });

/** Entrada de estoque ou ajuste de saldo, sempre com histórico. */
export const movimentarEstoque = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { produtoId: string; tipo: "entrada" | "ajuste"; quantidade: number; motivo?: string }) => {
      if (!input?.produtoId) throw new Error("Produto não informado");
      if (!["entrada", "ajuste"].includes(input.tipo)) throw new Error("Tipo inválido");
      if (!Number.isFinite(input.quantidade)) throw new Error("Quantidade inválida");
      return input;
    },
  )
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    await exigirRecurso(ctx.supabase, "estoque");
    const { data: saldo, error } = await ctx.supabase.rpc("movimentar_estoque", {
      _produto_id: data.produtoId,
      _tipo: data.tipo,
      _quantidade: data.quantidade,
      _motivo: data.motivo ?? null,
    });
    if (error) throw new Error(limpar(error.message));
    return { saldo: Number(saldo ?? 0) };
  });

/**
 * Exclui o produto apenas quando ele não tem nenhum histórico.
 * Com movimentações ou vínculo em OS, o produto é inativado e o histórico preservado.
 */
export const excluirOuInativarProduto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { produtoId: string }) => {
    if (!input?.produtoId) throw new Error("Produto não informado");
    return input;
  })
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    await exigirRecurso(ctx.supabase, "estoque");

    const { count: movs } = await ctx.supabase
      .from("estoque_movimentacoes")
      .select("id", { count: "exact", head: true })
      .eq("produto_id", data.produtoId);

    const { count: itens } = await (ctx.supabase as any)
      .from("os_itens_operacional")
      .select("id", { count: "exact", head: true })
      .eq("produto_id", data.produtoId);

    if ((movs ?? 0) > 0 || (itens ?? 0) > 0) {
      const { error } = await ctx.supabase
        .from("produtos")
        .update({ ativo: false })
        .eq("id", data.produtoId);
      if (error) throw new Error(error.message);
      return { acao: "inativado" as const };
    }

    const { error } = await ctx.supabase.from("produtos").delete().eq("id", data.produtoId);
    if (error) throw new Error(error.message);
    return { acao: "excluido" as const };
  });
