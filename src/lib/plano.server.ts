import { MSG_RECURSO_BLOQUEADO } from "@/lib/planos";

type SupabaseLike = {
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: any; error: any }>;
};

/**
 * Gate de plano no servidor. Usa a função org_tem_recurso do banco, que já
 * considera o plano efetivo (teste válido = premium, assinatura ativa = plano
 * contratado, demais status = nenhum recurso) e libera super admin.
 */
export async function exigirRecurso(supabase: SupabaseLike, feature: string) {
  const { data, error } = await supabase.rpc("org_tem_recurso", { _feature: feature });
  if (error || data !== true) throw new Error(MSG_RECURSO_BLOQUEADO(feature));
}

/** Verifica o recurso de uma oficina específica (usado em rotas públicas). */
export async function orgTemRecurso(
  supabase: SupabaseLike,
  feature: string,
  organizationId: string,
) {
  const { data, error } = await supabase.rpc("org_tem_recurso", {
    _feature: feature,
    _org: organizationId,
  });
  return !error && data === true;
}
