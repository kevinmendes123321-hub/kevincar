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
import { supabase } from "@/integrations/supabase/client";
import { lerPlaca, type DadosPlaca } from "@/lib/placa.functions";

type Historico = {
  total: number;
  ultimaVisita: string | null;
  servicos: { id: string; data: string; descricao: string; valor: number; pago: boolean }[];
};

const vazio: DadosPlaca & { cliente: string } = {
  placa: "",
  marca: "",
  modelo: "",
  ano: "",
  cor: "",
  combustivel: "",
  categoria: "",
  chassi: "",
  renavam: "",
  municipio: "",
  uf: "",
  cliente: "",
};

const normalizar = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dataBr = (iso: string) => {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
};

export type VeiculoInicial = {
  placa: string;
  marca?: string | null;
  modelo?: string | null;
  ano?: number | null;
  cor?: string | null;
  combustivel?: string | null;
  categoria?: string | null;
  chassi?: string | null;
  renavam?: string | null;
  municipio?: string | null;
  uf?: string | null;
  cliente?: string | null;
};

export function LeituraPlacaDialog({
  open,
  onOpenChange,
  onSalvo,
  veiculoInicial,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSalvo?: () => void;
  veiculoInicial?: VeiculoInicial | null;
}) {
  const ler = useServerFn(lerPlaca);
  const inputFoto = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ ...vazio });
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [historico, setHistorico] = useState<Historico | null>(null);

  const set = (campo: keyof typeof form, valor: string) =>
    setForm((f) => ({ ...f, [campo]: valor }));

  const reset = () => {
    setForm({ ...vazio });
    setHistorico(null);
  };

  useEffect(() => {
    if (!open) return;
    if (!veiculoInicial) return;
    setForm({
      placa: veiculoInicial.placa,
      marca: veiculoInicial.marca ?? "",
      modelo: veiculoInicial.modelo ?? "",
      ano: veiculoInicial.ano ? String(veiculoInicial.ano) : "",
      cor: veiculoInicial.cor ?? "",
      combustivel: veiculoInicial.combustivel ?? "",
      categoria: veiculoInicial.categoria ?? "",
      chassi: veiculoInicial.chassi ?? "",
      renavam: veiculoInicial.renavam ?? "",
      municipio: veiculoInicial.municipio ?? "",
      uf: veiculoInicial.uf ?? "",
      cliente: veiculoInicial.cliente ?? "",
    });
  }, [open, veiculoInicial]);

  async function buscarNoBanco(placa: string, dadosOcr?: DadosPlaca) {
    const { data: veiculo } = await supabase
      .from("veiculos")
      .select("*")
      .eq("placa", placa)
      .maybeSingle();

    if (veiculo) {
      setForm({
        placa: veiculo.placa,
        marca: veiculo.marca ?? "",
        modelo: veiculo.modelo ?? "",
        ano: veiculo.ano ? String(veiculo.ano) : "",
        cor: veiculo.cor ?? "",
        combustivel: veiculo.combustivel ?? "",
        categoria: veiculo.categoria ?? "",
        chassi: veiculo.chassi ?? "",
        renavam: veiculo.renavam ?? "",
        municipio: veiculo.municipio ?? "",
        uf: veiculo.uf ?? "",
        cliente: veiculo.cliente ?? "",
      });

      const { data: servicos } = await supabase
        .from("servicos_veiculo")
        .select("id, data, descricao, valor, pago")
        .eq("veiculo_id", veiculo.id)
        .order("data", { ascending: false });

      const lista = (servicos ?? []).map((s) => ({
        id: s.id,
        data: s.data,
        descricao: s.descricao,
        valor: Number(s.valor),
        pago: s.pago,
      }));

      setHistorico({
        total: lista.length,
        ultimaVisita: lista[0]?.data ?? null,
        servicos: lista.slice(0, 5),
      });
      toast.success("Veículo encontrado no cadastro");
      return;
    }

    setHistorico(null);
    if (dadosOcr) {
      setForm({ ...dadosOcr, cliente: "" });
      const { error } = await supabase.from("veiculos").insert({
        placa,
        marca: dadosOcr.marca || null,
        modelo: dadosOcr.modelo || null,
        ano: dadosOcr.ano ? Number(dadosOcr.ano) || null : null,
        cor: dadosOcr.cor || null,
        combustivel: dadosOcr.combustivel || null,
        categoria: dadosOcr.categoria || null,
        chassi: dadosOcr.chassi || null,
        renavam: dadosOcr.renavam || null,
        municipio: dadosOcr.municipio || null,
        uf: dadosOcr.uf || null,
      });
      if (error) console.error(error);
      else onSalvo?.();
      toast.warning("Veículo não encontrado", {
        description: "Cadastro criado com os dados da foto. Complete ou corrija e salve.",
      });
      return;
    }

    toast.warning("Veículo não encontrado", { description: "Preencha os dados manualmente." });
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
      const placa = normalizar(resultado.dados.placa);
      set("placa", placa);
      toast.success(`Placa lida: ${placa}`);
      await buscarNoBanco(placa, { ...resultado.dados, placa });
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível ler a placa");
    } finally {
      setLendo(false);
      if (inputFoto.current) inputFoto.current.value = "";
    }
  }

  async function salvar() {
    const placa = normalizar(form.placa);
    if (placa.length < 7) {
      toast.error("Informe uma placa válida");
      return;
    }
    setSalvando(true);
    const { error } = await supabase.from("veiculos").upsert(
      {
        placa,
        marca: form.marca || null,
        modelo: form.modelo || null,
        ano: form.ano ? Number(form.ano) || null : null,
        cor: form.cor || null,
        combustivel: form.combustivel || null,
        categoria: form.categoria || null,
        chassi: form.chassi || null,
        renavam: form.renavam || null,
        municipio: form.municipio || null,
        uf: form.uf || null,
        cliente: form.cliente || null,
      },
      { onConflict: "placa" },
    );
    setSalvando(false);
    if (error) {
      console.error(error);
      toast.error("Não foi possível salvar o veículo");
      return;
    }
    toast.success("Veículo salvo");
    onSalvo?.();
    onOpenChange(false);
    reset();
  }

  const campos: { key: keyof typeof form; label: string; placeholder?: string }[] = [
    { key: "marca", label: "Marca" },
    { key: "modelo", label: "Modelo" },
    { key: "ano", label: "Ano" },
    { key: "cor", label: "Cor" },
    { key: "combustivel", label: "Combustível" },
    { key: "categoria", label: "Categoria" },
    { key: "chassi", label: "Chassi" },
    { key: "renavam", label: "Renavam" },
    { key: "municipio", label: "Município" },
    { key: "uf", label: "UF" },
    { key: "cliente", label: "Cliente" },
  ];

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
          <DialogTitle>{veiculoInicial ? "Alterar veículo" : "Leitura de placa"}</DialogTitle>
          <DialogDescription>
            {veiculoInicial
              ? "Altere os dados do veículo e salve as mudanças."
              : "Fotografe ou envie a imagem da placa (Mercosul ou modelo antigo) e confira os dados antes de salvar."}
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

        <div className="space-y-2">
          <Label htmlFor="placa">Placa</Label>
          <div className="flex gap-2">
            <Input
              id="placa"
              value={form.placa}
              onChange={(e) => set("placa", normalizar(e.target.value))}
              onBlur={() => form.placa.length >= 7 && void buscarNoBanco(form.placa)}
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

        <div className="grid gap-3 sm:grid-cols-2">
          {campos.map((c) => (
            <div key={c.key} className="space-y-1.5">
              <Label htmlFor={c.key}>{c.label}</Label>
              <Input
                id={c.key}
                value={form[c.key]}
                onChange={(e) => set(c.key, e.target.value)}
                placeholder={c.placeholder}
              />
            </div>
          ))}
        </div>

        {historico && (
          <div className="rounded-xl border border-border bg-muted/40 p-4">
            <div className="flex flex-wrap gap-4 text-sm">
              <span>
                <strong>{historico.total}</strong> serviços realizados
              </span>
              <span>
                Última visita:{" "}
                <strong>{historico.ultimaVisita ? dataBr(historico.ultimaVisita) : "—"}</strong>
              </span>
            </div>
            {historico.servicos.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm">
                {historico.servicos.map((s) => (
                  <li key={s.id} className="flex justify-between gap-3">
                    <span className="text-muted-foreground">
                      {dataBr(s.data)} · {s.descricao}
                    </span>
                    <span className={s.pago ? "text-success" : "text-destructive"}>{brl(s.valor)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => void salvar()} disabled={salvando}>
            {salvando ? <Loader2 className="animate-spin" /> : <Save />}
            Salvar veículo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
