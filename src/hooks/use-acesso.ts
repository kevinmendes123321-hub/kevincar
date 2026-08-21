import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getContextoAcesso } from "@/lib/assinaturas.functions";

export function useAcesso() {
  const carregar = useServerFn(getContextoAcesso);
  const query = useQuery({
    queryKey: ["contexto-acesso"],
    queryFn: () => carregar(),
    staleTime: 60_000,
    retry: false,
  });

  const ctx = query.data ?? null;
  return {
    ...query,
    contexto: ctx,
    isSuperAdmin: ctx?.isSuperAdmin ?? false,
    status: ctx?.assinatura?.status ?? null,
    plano: ctx?.assinatura?.plano ?? null,
    temRecurso: (feature: string) => (ctx?.recursos ?? []).includes(feature),
    papel: ctx?.papel ?? null,
    permissoes: ctx?.permissoes ?? [],
    podeSuperAdmin: ctx?.isSuperAdmin ?? false,
    pode: (permissao: string) =>
      (ctx?.isSuperAdmin ?? false) || (ctx?.permissoes ?? []).includes(permissao),
  };
}
