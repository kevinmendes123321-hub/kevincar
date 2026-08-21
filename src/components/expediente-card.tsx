import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAcesso } from "@/hooks/use-acesso";
import {
  CHAVE_EXPEDIENTE,
  DIAS_SEMANA,
  emMinutos,
  expedienteSugerido,
  useExpediente,
  type PeriodoExpediente,
} from "@/lib/expediente";

type Linha = { inicio: string; fim: string };
type EstadoDia = { aberto: boolean; periodos: Linha[] };

const DIA_FECHADO: EstadoDia = { aberto: false, periodos: [{ inicio: "08:00", fim: "18:00" }] };

function montarEstado(periodos: PeriodoExpediente[]): Record<number, EstadoDia> {
  const base = periodos.length ? periodos : expedienteSugerido();
  const estado: Record<number, EstadoDia> = {};
  for (const dia of DIAS_SEMANA) {
    const doDia = base
      .filter((p) => p.dia_semana === dia.valor && p.ativo)
      .sort((a, b) => emMinutos(a.inicio) - emMinutos(b.inicio))
      .map((p) => ({ inicio: p.inicio, fim: p.fim }));
    estado[dia.valor] = doDia.length
      ? { aberto: true, periodos: doDia }
      : { ...DIA_FECHADO, periodos: [{ inicio: "08:00", fim: "18:00" }] };
  }
  return estado;
}

export function ExpedienteCard() {
  const qc = useQueryClient();
  const { temRecurso, pode } = useAcesso();
  const liberado = temRecurso("agenda");
  const podeEditar = pode("configuracoes.editar") || pode("os.criar");

  const { data: periodos = [], isLoading } = useExpediente(liberado);
  const [estado, setEstado] = useState<Record<number, EstadoDia>>(() => montarEstado([]));
  const [salvando, setSalvando] = useState(false);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    if (isLoading || carregado || !liberado) return;
    setEstado(montarEstado(periodos));
    setCarregado(true);
  }, [isLoading, carregado, liberado, periodos]);

  const semConfiguracao = useMemo(() => periodos.length === 0, [periodos]);

  function atualizarDia(dia: number, muda: Partial<EstadoDia>) {
    setEstado((e) => ({ ...e, [dia]: { ...(e[dia] ?? DIA_FECHADO), ...muda } }));
  }

  function atualizarLinha(dia: number, indice: number, campo: keyof Linha, valor: string) {
    setEstado((e) => {
      const atual = e[dia] ?? DIA_FECHADO;
      const linhas = atual.periodos.map((l, i) => (i === indice ? { ...l, [campo]: valor } : l));
      return { ...e, [dia]: { ...atual, periodos: linhas } };
    });
  }

  function adicionarPeriodo(dia: number) {
    setEstado((e) => {
      const atual = e[dia] ?? DIA_FECHADO;
      return {
        ...e,
        [dia]: { ...atual, periodos: [...atual.periodos, { inicio: "14:00", fim: "18:00" }] },
      };
    });
  }

  function removerPeriodo(dia: number, indice: number) {
    setEstado((e) => {
      const atual = e[dia] ?? DIA_FECHADO;
      if (atual.periodos.length <= 1) return e;
      return {
        ...e,
        [dia]: { ...atual, periodos: atual.periodos.filter((_, i) => i !== indice) },
      };
    });
  }

  async function salvar() {
    const novos: { dia_semana: number; inicio: string; fim: string; ativo: boolean }[] = [];
    for (const dia of DIAS_SEMANA) {
      const atual = estado[dia.valor];
      if (!atual?.aberto) continue;
      for (const linha of atual.periodos) {
        if (!linha.inicio || !linha.fim) {
          toast.error(`Preencha os horários de ${dia.nome}.`);
          return;
        }
        if (emMinutos(linha.fim) <= emMinutos(linha.inicio)) {
          toast.error(`Em ${dia.nome}, o horário final precisa ser maior que o inicial.`);
          return;
        }
        novos.push({
          dia_semana: dia.valor,
          inicio: linha.inicio,
          fim: linha.fim,
          ativo: true,
        });
      }
    }

    setSalvando(true);
    try {
      const { error: erroLimpeza } = await supabase
        .from("expediente")
        .delete()
        .gte("dia_semana", 0);
      if (erroLimpeza) throw erroLimpeza;

      if (novos.length) {
        // organization_id vem do gatilho set_org_id no banco
        const { error } = await supabase
          .from("expediente")
          .insert(novos as unknown as never);
        if (error) throw error;
      }
      await qc.invalidateQueries({ queryKey: CHAVE_EXPEDIENTE });
      toast.success("Horário de funcionamento salvo");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível salvar os horários");
    } finally {
      setSalvando(false);
    }
  }

  if (!liberado) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Horário de funcionamento</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Defina os dias e horários de atendimento. Para ter intervalo, use dois períodos no mesmo
          dia (por exemplo 08:00–12:00 e 14:00–18:00).
          {semConfiguracao && " A sugestão abaixo só é gravada quando você salvar."}
        </p>

        <div className="space-y-2">
          {DIAS_SEMANA.map((dia) => {
            const atual = estado[dia.valor] ?? DIA_FECHADO;
            return (
              <div key={dia.valor} className="rounded-lg border border-border p-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-foreground">{dia.nome}</span>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    {atual.aberto ? "Aberto" : "Fechado"}
                    <Switch
                      checked={atual.aberto}
                      disabled={!podeEditar}
                      onCheckedChange={(v) => atualizarDia(dia.valor, { aberto: v })}
                      aria-label={`${dia.nome} aberto`}
                    />
                  </label>
                </div>

                {atual.aberto && (
                  <div className="mt-3 space-y-2">
                    {atual.periodos.map((linha, i) => (
                      <div key={i} className="flex flex-wrap items-center gap-2">
                        <Input
                          type="time"
                          className="w-[118px]"
                          value={linha.inicio}
                          disabled={!podeEditar}
                          onChange={(e) =>
                            atualizarLinha(dia.valor, i, "inicio", e.target.value)
                          }
                          aria-label={`Início do período ${i + 1} de ${dia.nome}`}
                        />
                        <span className="text-sm text-muted-foreground">às</span>
                        <Input
                          type="time"
                          className="w-[118px]"
                          value={linha.fim}
                          disabled={!podeEditar}
                          onChange={(e) => atualizarLinha(dia.valor, i, "fim", e.target.value)}
                          aria-label={`Fim do período ${i + 1} de ${dia.nome}`}
                        />
                        {atual.periodos.length > 1 && podeEditar && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removerPeriodo(dia.valor, i)}
                            aria-label="Remover período"
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {podeEditar && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => adicionarPeriodo(dia.valor)}
                      >
                        <Plus className="h-4 w-4" /> Adicionar intervalo
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {podeEditar && (
          <Button type="button" onClick={salvar} disabled={salvando || isLoading}>
            {salvando ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Salvar horários
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
