import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Loader2, ScanLine, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { lerPlaca } from "@/lib/placa.functions";
import {
  CAMPOS_POR_TIPO,
  TIPOS_ITEM,
  configSegmento,
  normalizarPlaca,
  placaOuNulo,
  type TipoItem,
} from "@/lib/segmento-item";

export type VeiculoInicial = Tables<"veiculos">;

const COLUNAS_TEXTO = [
  "marca",
  "modelo",
  "cor",
  "combustivel",
  "categoria",
  "chassi",
  "renavam",
  "municipio",
  "uf",
  "identificador",
] as const;

type FormItem = Record<string, string> & { tipo_item: TipoItem };

function formVazio(tipo: TipoItem): FormItem {
  const base: Record<string, string> = {
    placa: "",
    nome_item: "",
    cliente_id: "",
    observacoes: "",
    ano: "",
    km: "",
  };
  for (const c of COLUNAS_TEXTO) base[c] = "";
  return { ...base, tipo_item: tipo } as FormItem;
}

function formDoVeiculo(v: VeiculoInicial): FormItem {
  const attrs = (v.atributos ?? {}) as Record<string, unknown>;
  const base: Record<string, string> = {
    placa: v.placa ?? "",
    nome_item: v.nome_item ?? "",
    cliente_id: v.cliente_id ?? "",
    observacoes: v.observacoes ?? "",
    ano: v.ano ? String(v.ano) : "",
    km: v.km != null ? String(v.km) : "",
  };
  for (const c of COLUNAS_TEXTO) base[c] = (v[c] as string | null) ?? "";
  for (const [k, val] of Object.entries(attrs)) base[k] = val == null ? "" : String(val);
  return { ...base, tipo_item: (v.tipo_item as TipoItem) ?? "carro" } as FormItem;
}

export function LeituraPlacaDialog({
  open,
  onOpenChange,
  onSalvo,
  veiculoInicial,
  segmento,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSalvo?: () => void;
  veiculoInicial?: VeiculoInicial | null;
  segmento?: string | null;
}) {
  const cfg = configSegmento(segmento);
  const ler = useServerFn(lerPlaca);
  const inputFoto = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormItem>(() => formVazio(cfg.tipoPadrao));
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes-select"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id, nome")
        .order("nome", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const set = (campo: string, valor: string) => setForm((f) => ({ ...f, [campo]: valor }));

  const reset = () => setForm(formVazio(cfg.tipoPadrao));

  useEffect(() => {
    if (!open) return;
    setForm(veiculoInicial ? formDoVeiculo(veiculoInicial) : formVazio(cfg.tipoPadrao));
  }, [open, veiculoInicial, cfg.tipoPadrao]);

  async function buscarNoBanco(placaBruta: string) {
    const placa = normalizarPlaca(placaBruta);
    if (placa.length < 7) return;
    const { data: veiculo } = await supabase
      .from("veiculos")
      .select("*")
      .eq("placa", placa)
      .maybeSingle();

    if (veiculo) {
      setForm(formDoVeiculo(veiculo));
      toast.success("Item já cadastrado — dados carregados");
    }
  }

  async function aoEscolherFoto(file: File) {
    setLendo(true);
    try {
      const imagem = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Falha ao ler a imagem"));
        reader.readAsDataURL(file);
      });

      const resultado = await ler({ data: { imagem } });
      if (!resultado.ok || !resultado.dados) {
        toast.error(resultado.erro ?? "Não foi possível ler a placa");
        return;
      }
      const d = resultado.dados;
      const placa = normalizarPlaca(d.placa);
      setForm((f) => ({
        ...f,
        placa,
        marca: d.marca || f.marca,
        modelo: d.modelo || f.modelo,
        ano: d.ano || f.ano,
        cor: d.cor || f.cor,
        combustivel: d.combustivel || f.combustivel,
        categoria: d.categoria || f.categoria,
        chassi: d.chassi || f.chassi,
        renavam: d.renavam || f.renavam,
        municipio: d.municipio || f.municipio,
        uf: d.uf || f.uf,
      }));
      toast.success(`Placa lida: ${placa}`);
      await buscarNoBanco(placa);
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível ler a placa");
    } finally {
      setLendo(false);
      if (inputFoto.current) inputFoto.current.value = "";
    }
  }

  async function salvar() {
    const tipo = form.tipo_item;
    const campos = CAMPOS_POR_TIPO[tipo];
    const km = form.km.trim() ? Number(form.km.replace(",", ".")) : null;
    if (km != null && (Number.isNaN(km) || km < 0)) {
      toast.error("Quilometragem inválida");
      return;
    }

    const temIdentificacao =
      form.placa.trim() ||
      form.nome_item.trim() ||
      form.marca?.trim() ||
      form.modelo?.trim() ||
      form.identificador?.trim();
    if (!temIdentificacao) {
      toast.error("Informe ao menos placa, nome, marca, modelo ou identificador");
      return;
    }

    const atributos: Record<string, string> = {};
    for (const c of campos) {
      if (c.atributo && form[c.key]?.trim()) atributos[c.key] = form[c.key].trim();
    }

    const payload: Record<string, unknown> = {
      tipo_item: tipo,
      placa: placaOuNulo(form.placa),
      nome_item: form.nome_item.trim() || null,
      cliente_id: form.cliente_id || null,
      cliente: clientes.find((c) => c.id === form.cliente_id)?.nome ?? null,
      observacoes: form.observacoes.trim() || null,
      ano: form.ano.trim() ? Number(form.ano) || null : null,
      km,
      atributos,
    };
    for (const c of COLUNAS_TEXTO) payload[c] = form[c]?.trim() || null;

    setSalvando(true);
    const { error } = veiculoInicial
      ? await supabase.from("veiculos").update(payload).eq("id", veiculoInicial.id)
      : await supabase.from("veiculos").insert(payload as never);
    setSalvando(false);

    if (error) {
      console.error(error);
      toast.error(
        error.code === "23505"
          ? "Já existe um item com esta placa nesta oficina"
          : "Não foi possível salvar",
      );
      return;
    }
    toast.success(veiculoInicial ? "Item atualizado" : "Item salvo");
    onSalvo?.();
    onOpenChange(false);
    reset();
  }

  const campos = CAMPOS_POR_TIPO[form.tipo_item];
  const mostrarPlaca = form.tipo_item === "carro" || form.tipo_item === "moto";

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) reset();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {veiculoInicial ? `Alterar ${cfg.rotulo.toLowerCase()}` : `Novo ${cfg.rotulo.toLowerCase()}`}
          </DialogTitle>
          <DialogDescription>
            Nenhum campo é obrigatório além de uma identificação mínima. A placa é opcional.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputFoto}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void aoEscolherFoto(file);
          }}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Tipo do item</Label>
            <Select value={form.tipo_item} onValueChange={(v) => set("tipo_item", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_ITEM.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Cliente (opcional)</Label>
            <Select
              value={form.cliente_id || "nenhum"}
              onValueChange={(v) => set("cliente_id", v === "nenhum" ? "" : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sem cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nenhum">Sem cliente</SelectItem>
                {clientes.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {mostrarPlaca && (
          <div className="space-y-2">
            <Label htmlFor="placa">Placa (opcional)</Label>
            <div className="flex gap-2">
              <Input
                id="placa"
                value={form.placa}
                onChange={(e) => set("placa", normalizarPlaca(e.target.value))}
                onBlur={() => void buscarNoBanco(form.placa)}
                placeholder="ABC1D23"
                className="font-bold tracking-widest uppercase"
              />
              <Button type="button" onClick={() => inputFoto.current?.click()} disabled={lendo}>
                {lendo ? <Loader2 className="animate-spin" /> : <ScanLine />}
                Ler placa
              </Button>
            </div>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Camera className="h-3 w-3" /> No celular a câmera abre direto para fotografar a placa.
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="nome_item">Nome do item (opcional)</Label>
          <Input
            id="nome_item"
            value={form.nome_item}
            onChange={(e) => set("nome_item", e.target.value)}
            placeholder="Gol G5, CG 160, Caloi Elite, Compressor Schulz..."
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {campos.map((c) => (
            <div key={c.key} className="space-y-1.5">
              <Label htmlFor={c.key}>{c.label}</Label>
              <Input
                id={c.key}
                value={form[c.key] ?? ""}
                inputMode={c.numero ? "numeric" : undefined}
                onChange={(e) => set(c.key, e.target.value)}
                placeholder={c.placeholder}
              />
            </div>
          ))}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="observacoes">Observações</Label>
          <Textarea
            id="observacoes"
            value={form.observacoes}
            onChange={(e) => set("observacoes", e.target.value)}
            rows={2}
          />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => void salvar()} disabled={salvando}>
            {salvando ? <Loader2 className="animate-spin" /> : <Save />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
