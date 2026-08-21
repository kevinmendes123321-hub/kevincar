import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type AgendaConfig = {
  exigir_confirmacao: boolean;
  antecedencia_min_horas: number;
  cancelamento_limite_horas: number;
  sinal_padrao: boolean;
  sinal_valor_padrao: number;
};

export const AGENDA_CONFIG_PADRAO: AgendaConfig = {
  exigir_confirmacao: false,
  antecedencia_min_horas: 0,
  cancelamento_limite_horas: 0,
  sinal_padrao: false,
  sinal_valor_padrao: 0,
};

export const CHAVE_AGENDA_CONFIG = ["agenda-config"] as const;

export const OPCOES_HORAS = [
  { valor: 0, label: "Sem restrição" },
  { valor: 1, label: "1 hora antes" },
  { valor: 2, label: "2 horas antes" },
  { valor: 6, label: "6 horas antes" },
  { valor: 12, label: "12 horas antes" },
  { valor: 24, label: "24 horas antes" },
];

export const OPCOES_ANTECEDENCIA = [
  { valor: 0, label: "Sem antecedência mínima" },
  { valor: 1, label: "1 hora" },
  { valor: 2, label: "2 horas" },
  { valor: 6, label: "6 horas" },
  { valor: 12, label: "12 horas" },
  { valor: 24, label: "24 horas" },
];

export function useAgendaConfig(habilitado = true) {
  return useQuery({
    queryKey: CHAVE_AGENDA_CONFIG,
    enabled: habilitado,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("agenda_config")
        .select(
          "exigir_confirmacao, antecedencia_min_horas, cancelamento_limite_horas, sinal_padrao, sinal_valor_padrao",
        )
        .maybeSingle();
      if (error) throw error;
      return (data as AgendaConfig | null) ?? AGENDA_CONFIG_PADRAO;
    },
  });
}

/** Cria ou atualiza a configuração da empresa (organization_id vem do gatilho). */
export async function salvarAgendaConfig(valores: AgendaConfig) {
  const { data: atual, error: erroLeitura } = await supabase
    .from("agenda_config")
    .select("id")
    .maybeSingle();
  if (erroLeitura) throw erroLeitura;

  if (atual?.id) {
    const { error } = await supabase.from("agenda_config").update(valores).eq("id", atual.id);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from("agenda_config").insert(valores as never);
  if (error) throw error;
}
