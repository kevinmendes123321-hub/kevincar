import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { movimentarEstoque } from "@/lib/estoque.functions";
import { qtdFmt, type Produto } from "@/lib/estoque";

type Props = {
  produto: Produto | null;
  tipo: "entrada" | "ajuste";
  onOpenChange: (v: boolean) => void;
};

export function EstoqueMovimentoDialog({ produto, tipo, onOpenChange }: Props) {
  const qc = useQueryClient();
  const mover = useServerFn(movimentarEstoque);
  const [quantidade, setQuantidade] = useState("");
  const [motivo, setMotivo] = useState("");

  useEffect(() => {
    if (produto) {
      setQuantidade(tipo === "ajuste" ? String(produto.quantidade) : "");
      setMotivo("");
    }
  }, [produto, tipo]);

  const salvar = useMutation({
    mutationFn: async () => {
      if (!produto) return;
      const qtd = Number(String(quantidade).replace(",", "."));
      if (!Number.isFinite(qtd)) throw new Error("Informe uma quantidade válida");
      if (tipo === "entrada" && qtd <= 0) throw new Error("A entrada deve ser maior que zero");
      if (tipo === "ajuste" && qtd < 0) throw new Error("O saldo não pode ser negativo");
      await mover({
        data: {
          produtoId: produto.id,
          tipo,
          quantidade: qtd,
          ...(motivo.trim() ? { motivo: motivo.trim() } : {}),
        },
      });
    },
    onSuccess: () => {
      toast.success(tipo === "entrada" ? "Entrada registrada" : "Saldo ajustado");
      qc.invalidateQueries({ queryKey: ["produtos"] });
      qc.invalidateQueries({ queryKey: ["estoque-movimentacoes"] });
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={Boolean(produto)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {tipo === "entrada" ? "Entrada de estoque" : "Ajustar saldo"}
          </DialogTitle>
          <DialogDescription>
            {produto?.nome} — saldo atual {qtdFmt(produto?.quantidade ?? 0)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>{tipo === "entrada" ? "Quantidade a entrar" : "Novo saldo real"}</Label>
            <Input
              inputMode="decimal"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>Motivo</Label>
            <Input
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder={tipo === "entrada" ? "Compra, devolução..." : "Contagem, perda, quebra..."}
            />
          </div>
        </div>

        <DialogFooter className="p-6 pt-0">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>
            {salvar.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
