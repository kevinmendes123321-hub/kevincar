import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { useAcesso } from "@/hooks/use-acesso";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AGENDA_CONFIG_PADRAO,
  CHAVE_AGENDA_CONFIG,
  OPCOES_ANTECEDENCIA,
  OPCOES_HORAS,
  salvarAgendaConfig,
  useAgendaConfig,
  type AgendaConfig,
} from "@/lib/agenda-config";
import { mascaraMoeda, moedaParaCampo, parseMoeda } from "@/lib/utils";

export function AgendaConfigCard() {
  const queryClient = useQueryClient();
  const { temRecurso, pode } = useAcesso();
  const liberado = temRecurso("agenda");
  const podeEditar = pode("configuracoes.editar");

  const { data, isLoading } = useAgendaConfig(liberado);
  const [form, setForm] = useState<AgendaConfig>(AGENDA_CONFIG_PADRAO);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  if (!liberado) return null;

  const salvar = async () => {
    setSalvando(true);
    try {
      await salvarAgendaConfig({
        ...form,
        sinal_valor_padrao: Math.max(0, Number(form.sinal_valor_padrao) || 0),
      });
      await queryClient.invalidateQueries({ queryKey: CHAVE_AGENDA_CONFIG });
      toast.success("Regras da agenda salvas.");
    } catch (e) {
      toast.error((e as Error).message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card className="border-border bg-card dark:border-emerald-900/20 dark:bg-card/50 backdrop-blur-sm rounded-2xl overflow-hidden shadow-sm">
      <CardHeader className="border-b border-border dark:border-emerald-900/10 pb-4">
        <CardTitle className="text-base font-bold">Regras da agenda</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor="exigir-confirmacao" className="text-slate-900 dark:text-foreground font-semibold">Exigir confirmação do cliente</Label>
                <p className="text-xs text-slate-800 dark:text-muted-foreground">
                  Novos horários ficam como “Agendado” até o cliente confirmar pelo link.
                </p>
              </div>
              <Switch
                id="exigir-confirmacao"
                checked={form.exigir_confirmacao}
                onCheckedChange={(v) => setForm((f) => ({ ...f, exigir_confirmacao: v }))}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-slate-900 dark:text-foreground font-semibold">Antecedência mínima para agendar</Label>
                <Select
                  value={String(form.antecedencia_min_horas)}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, antecedencia_min_horas: Number(v) }))
                  }
                >
                  <SelectTrigger className="border-border bg-white dark:border-emerald-900/30 dark:bg-emerald-950/20 text-slate-900 dark:text-foreground focus:ring-emerald-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OPCOES_ANTECEDENCIA.map((o) => (
                      <SelectItem key={o.valor} value={String(o.valor)}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-slate-900 dark:text-foreground font-semibold">Cancelamento pelo cliente até</Label>
                <Select
                  value={String(form.cancelamento_limite_horas)}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, cancelamento_limite_horas: Number(v) }))
                  }
                >
                  <SelectTrigger className="border-border bg-white dark:border-emerald-900/30 dark:bg-emerald-950/20 text-slate-900 dark:text-foreground focus:ring-emerald-500">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {OPCOES_HORAS.map((o) => (
                      <SelectItem key={o.valor} value={String(o.valor)}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor="sinal-padrao" className="text-slate-900 dark:text-foreground font-semibold">Pedir sinal por padrão</Label>
                <p className="text-xs text-slate-800 dark:text-muted-foreground">
                  Controle interno: o sistema não cobra, apenas registra se o sinal foi recebido.
                </p>
              </div>
              <Switch
                id="sinal-padrao"
                checked={form.sinal_padrao}
                onCheckedChange={(v) => setForm((f) => ({ ...f, sinal_padrao: v }))}
              />
            </div>

            <div className="space-y-1.5 sm:max-w-56">
              <Label htmlFor="sinal-valor" className="text-slate-900 dark:text-foreground font-semibold">Valor sugerido do sinal (R$)</Label>
              <Input
                id="sinal-valor"
                inputMode="decimal"
                placeholder="0,00"
                value={moedaParaCampo(form.sinal_valor_padrao ?? 0)}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    sinal_valor_padrao: parseMoeda(mascaraMoeda(e.target.value)),
                  }))
                }
                className="border-border bg-white dark:border-emerald-900/30 dark:bg-emerald-950/20 text-slate-900 dark:text-foreground focus-visible:ring-emerald-500"
              />
            </div>

            {podeEditar && (
              <Button 
                onClick={salvar} 
                disabled={salvando}
                className="bg-primary hover:bg-primary-dark text-white font-bold"
              >
                {salvando ? <Loader2 className="size-4 animate-spin mr-2" /> : <Save className="size-4 mr-2" />}
                Salvar regras
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
