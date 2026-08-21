import { useQuery } from "@tanstack/react-query";
import { Wrench } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAcesso } from "@/hooks/use-acesso";
import { supabase } from "@/integrations/supabase/client";
import { completarOS, origemOS } from "@/lib/os-consulta";

export const numeroOS = (n: number | null | undefined) =>
  n == null ? "—" : `OS #${String(n).padStart(4, "0")}`;

const brlBase = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dataBR = (iso: string) => {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
};

export function HistoricoCliente({
  cliente,
  onOpenChange,
}: {
  cliente: { id: string; nome: string } | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { pode } = useAcesso();
  const podeFinanceiro = pode("financeiro.ver");
  const brl = (v: number) => (podeFinanceiro ? brlBase(v) : "—");
  const { data: servicos = [], isLoading } = useQuery({
    queryKey: ["historico-cliente", cliente?.id, podeFinanceiro],
    enabled: Boolean(cliente),
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from(origemOS(podeFinanceiro))
        .select(
          podeFinanceiro
            ? "id, numero, data, descricao, servico, veiculo, placa, valor, valor_scanner, usou_scanner, pago"
            : "id, numero, data, descricao, servico, veiculo, placa, usou_scanner, pago",
        )
        .eq("cliente_id", cliente!.id)
        .order("data", { ascending: false });
      if (error) throw error;
      return completarOS((data ?? []) as any[]) as any[];
    },
  });

  const total = servicos.reduce(
    (a, s) => a + Number(s.valor ?? 0) + Number(s.valor_scanner ?? 0),
    0,
  );
  const pendente = servicos
    .filter((s) => !s.pago)
    .reduce((a, s) => a + Number(s.valor ?? 0) + Number(s.valor_scanner ?? 0), 0);

  return (
    <Dialog open={cliente !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Histórico de {cliente?.nome ?? "cliente"}</DialogTitle>
          <DialogDescription>Todos os atendimentos registrados para este cliente.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs uppercase text-muted-foreground">Total</p>
            <p className="text-lg font-bold tabular-nums">{brl(total)}</p>
          </div>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-xs uppercase text-muted-foreground">Pendente</p>
            <p className="text-lg font-bold tabular-nums text-destructive">{brl(pendente)}</p>
          </div>
        </div>

        <div className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground">Carregando histórico...</p>}
          {!isLoading && servicos.length === 0 && (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-center">
              <Wrench className="h-6 w-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Nenhum atendimento registrado ainda.</p>
            </div>
          )}
          {servicos.map((s) => (
            <div key={s.id} className="rounded-xl border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">{numeroOS(s.numero)}</p>
                  <p className="font-medium">{s.servico || s.descricao}</p>
                  <p className="text-xs text-muted-foreground">
                    {dataBR(s.data)}
                    {s.veiculo ? ` · ${s.veiculo}` : ""}
                    {s.placa ? ` · ${s.placa}` : ""}
                    {s.usou_scanner ? " · com scanner" : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">
                    {brl(Number(s.valor ?? 0) + Number(s.valor_scanner ?? 0))}
                  </p>
                  <p className={s.pago ? "text-xs text-success" : "text-xs text-destructive"}>
                    {s.pago ? "Pago" : "Pendente"}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
