import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Box, Info } from "lucide-react";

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
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { categoriasPara, type Produto } from "@/lib/estoque";
import { mascaraMoeda, moedaParaCampo, parseMoeda } from "@/lib/utils";

const vazio = {
  nome: "",
  sku: "",
  categoria: "",
  estoque_minimo: "",
  preco_custo: "",
  preco_venda: "",
  observacao: "",
  ativo: true,
  quantidade: "",
};

const num = (v: string) => Number(String(v).replace(",", ".")) || 0;

type Props = {
  aberto: boolean;
  onOpenChange: (v: boolean) => void;
  produto: Produto | null;
  tipoNegocio?: string | null;
  produtos: Produto[];
};

export function ProdutoForm({ aberto, onOpenChange, produto, tipoNegocio, produtos }: Props) {
  const qc = useQueryClient();
  const [form, setForm] = useState(vazio);
  const categorias = categoriasPara(tipoNegocio);

  useEffect(() => {
    if (!aberto) return;
    setForm(
      produto
        ? {
            nome: produto.nome,
            sku: produto.sku ?? "",
            categoria: produto.categoria ?? "",
            estoque_minimo: String(produto.estoque_minimo ?? ""),
            preco_custo: produto.preco_custo ? moedaParaCampo(produto.preco_custo) : "",
            preco_venda: produto.preco_venda ? moedaParaCampo(produto.preco_venda) : "",
            observacao: produto.observacao ?? "",
            ativo: produto.ativo,
            quantidade: "",
          }
        : vazio,
    );
  }, [aberto, produto]);

  const nomeRepetido =
    form.nome.trim().length > 1 &&
    produtos.some(
      (p) =>
        p.id !== produto?.id &&
        p.nome.trim().toLowerCase() === form.nome.trim().toLowerCase(),
    );

  const salvar = useMutation({
    mutationFn: async () => {
      const nome = form.nome.trim();
      if (!nome) throw new Error("Informe o nome do produto");
      const payload = {
        nome,
        sku: form.sku.trim() || null,
        categoria: form.categoria.trim() || null,
        estoque_minimo: num(form.estoque_minimo),
        preco_custo: parseMoeda(form.preco_custo),
        preco_venda: parseMoeda(form.preco_venda),
        observacao: form.observacao.trim() || null,
        ativo: form.ativo,
      };
      if (produto) {
        const { error } = await supabase.from("produtos").update(payload).eq("id", produto.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("produtos")
          // organization_id é preenchido pelo trigger set_org_id no banco
          .insert({ ...payload, quantidade: num(form.quantidade) } as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(produto ? "Produto atualizado" : "Produto cadastrado");
      qc.invalidateQueries({ queryKey: ["produtos"] });
      onOpenChange(false);
    },
    onError: (e: Error) =>
      toast.error(
        e.message.includes("produtos_org_sku_idx")
          ? "Já existe um produto com este SKU nesta oficina."
          : e.message,
      ),
  });

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{produto ? "Editar produto" : "Novo produto"}</DialogTitle>
          <DialogDescription>
            Peças e materiais usados nas ordens de serviço da sua oficina.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Nome *</Label>
            <Input
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              placeholder="Ex.: Pastilha de freio dianteira"
            />
            {nomeRepetido && (
              <p className="text-xs text-warning">
                Já existe um produto com este nome. Tudo bem — você pode cadastrar variações.
              </p>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>SKU / código (opcional)</Label>
              <Input
                value={form.sku}
                onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
                placeholder="Único por oficina"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select
                value={form.categoria || "sem"}
                onValueChange={(v) => setForm((f) => ({ ...f, categoria: v === "sem" ? "" : v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sem">Sem categoria</SelectItem>
                  {categorias.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {!produto && (
              <div className="space-y-1.5">
                <Label>Quantidade inicial</Label>
                <Input
                  inputMode="decimal"
                  value={form.quantidade}
                  onChange={(e) => setForm((f) => ({ ...f, quantidade: e.target.value }))}
                  placeholder="0"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Estoque mínimo</Label>
              <Input
                inputMode="decimal"
                value={form.estoque_minimo}
                onChange={(e) => setForm((f) => ({ ...f, estoque_minimo: e.target.value }))}
                placeholder="0"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Preço de custo (R$)</Label>
              <Input
                inputMode="decimal"
                value={form.preco_custo}
                onChange={(e) => setForm((f) => ({ ...f, preco_custo: mascaraMoeda(e.target.value) }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Preço de venda (R$)</Label>
              <Input
                inputMode="decimal"
                value={form.preco_venda}
                onChange={(e) => setForm((f) => ({ ...f, preco_venda: mascaraMoeda(e.target.value) }))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Observação</Label>
            <Input
              value={form.observacao}
              onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
              placeholder="Marca, aplicação, prateleira..."
            />
          </div>

          {produto && (
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={form.ativo}
                onCheckedChange={(v) => setForm((f) => ({ ...f, ativo: v }))}
              />
              Produto ativo
            </label>
          )}

          {produto && (
            <p className="text-xs text-muted-foreground">
              A quantidade em estoque só muda por entrada, ajuste ou ordem de serviço — assim o
              histórico fica sempre completo.
            </p>
          )}
        </div>

        <DialogFooter className="p-6 pt-0">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>
            {salvar.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
