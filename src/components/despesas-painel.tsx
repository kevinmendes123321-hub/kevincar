import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Info, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { format, parse, isValid } from "date-fns";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useServerFn } from "@tanstack/react-start";

import { criarDespesa, excluirDespesa } from "@/lib/despesas.functions";
import { CATEGORIAS_DESPESA } from "@/lib/despesas";
import { brl, type Despesa } from "@/lib/financeiro";
import { mascaraMoeda, parseMoeda } from "@/lib/utils";

type Props = { despesas: Despesa[] };

const hojeISO = () => format(new Date(), "yyyy-MM-dd");

function dataBR(valor: string) {
  const d = parse(valor.slice(0, 10), "yyyy-MM-dd", new Date());
  return isValid(d) ? format(d, "dd/MM/yyyy") : valor;
}

export function DespesasPainel({ despesas }: Props) {
  const qc = useQueryClient();
  const criarDespesaFn = useServerFn(criarDespesa);
  const excluirDespesaFn = useServerFn(excluirDespesa);
  const [aberto, setAberto] = useState(false);
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState<string>("");
  const [valor, setValor] = useState("");
  const [data, setData] = useState(hojeISO());
  const [observacao, setObservacao] = useState("");

  const criar = useMutation({
    mutationFn: async () => {
      await criarDespesaFn({
        data: {
          descricao: descricao.trim(),
          categoria: categoria || null,
          valor: parseMoeda(valor),
          data,
          observacao: observacao.trim() || null,
        },
      });
    },
    onSuccess: () => {
      toast.success("Despesa registrada.");
      setDescricao("");
      setCategoria("");
      setValor("");
      setObservacao("");
      setData(hojeISO());
      setAberto(false);
      qc.invalidateQueries({ queryKey: ["despesas"] });
    },
    onError: () => toast.error("Não foi possível salvar a despesa."),
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      await excluirDespesaFn({ data: { id } });
    },
    onSuccess: () => {
      toast.success("Despesa excluída.");
      qc.invalidateQueries({ queryKey: ["despesas"] });
    },
    onError: () => toast.error("Não foi possível excluir."),
  });

  const total = despesas.reduce((a, d) => a + Number(d.valor ?? 0), 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <div>
          <CardTitle className="text-base">Despesas do período</CardTitle>
          <p className="text-sm text-muted-foreground">Total: {brl(total)}</p>
        </div>
        <Button size="sm" onClick={() => setAberto((v) => !v)}>
          <Plus className="h-4 w-4" /> Nova despesa
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="flex items-start gap-2 rounded-md bg-muted p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Registre aqui apenas despesas operacionais adicionais (aluguel, energia, salários...). O
          custo das peças já informado nos itens da ordem de serviço não deve ser lançado de novo
          aqui, para não descontar duas vezes do resultado.
        </p>

        {aberto && (
          <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Descrição</Label>
              <Input
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Conta de energia"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIAS_DESPESA.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Valor (R$)</Label>
              <Input
                inputMode="decimal"
                placeholder="0,00"
                value={valor}
                onChange={(e) => setValor(mascaraMoeda(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Data</Label>
              <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Observação</Label>
              <Textarea
                rows={2}
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Button
                disabled={!descricao.trim() || criar.isPending}
                onClick={() => criar.mutate()}
              >
                {criar.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Salvar despesa
              </Button>
            </div>
          </div>
        )}

        {despesas.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhuma despesa no período.
          </p>
        ) : (
          <div className="divide-y">
            {despesas.map((d) => (
              <div key={d.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{d.descricao}</p>
                  <p className="text-xs text-muted-foreground">
                    {dataBR(d.data)}
                    {d.categoria ? ` · ${d.categoria}` : ""}
                  </p>
                </div>
                <span className="text-sm font-semibold">{brl(Number(d.valor ?? 0))}</span>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => remover.mutate(d.id)}
                  aria-label="Excluir despesa"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
