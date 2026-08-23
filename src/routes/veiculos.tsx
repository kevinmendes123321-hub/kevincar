import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Car, ScanLine, Pencil, Trash2, Wrench, Calendar, Palette, CreditCard } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LeituraPlacaDialog } from "@/components/leitura-placa-dialog";
import { PageHeader } from "@/components/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAcesso } from "@/hooks/use-acesso";
import { completarOS, origemOS } from "@/lib/os-consulta";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { configSegmento, rotuloItem } from "@/lib/segmento-item";

type Veiculo = Tables<"veiculos">;

export const Route = createFileRoute("/veiculos")({
  head: () => ({
    meta: [
      { title: "Veículos e itens | Gestor Pro" },
      {
        name: "description",
        content:
          "Cadastro de veículos, motos, bicicletas e equipamentos atendidos, com leitura opcional de placa por foto e histórico de serviços.",
      },
      { property: "og:title", content: "Veículos e itens | Gestor Pro" },
      {
        property: "og:description",
        content: "Cadastre o que você atende: carro, moto, bicicleta ou equipamento.",
      },
    ],
  }),
  component: VeiculosPage,
});

const brlBase = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dataBr = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
};

function VeiculosPage() {
  const { contexto, pode } = useAcesso();
  const podeFinanceiro = pode("financeiro.ver");
  const brl = (v: number) => (podeFinanceiro ? brlBase(v) : "—");
  const cfg = configSegmento(contexto?.organizacao_segmento ?? null);

  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [detalhe, setDetalhe] = useState<Veiculo | null>(null);
  const [editando, setEditando] = useState<Veiculo | null>(null);
  const [excluindo, setExcluindo] = useState<Veiculo | null>(null);

  const { data: veiculos = [], refetch } = useQuery({
    queryKey: ["veiculos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("veiculos")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: servicos = [] } = useQuery({
    queryKey: ["servicos-veiculo", detalhe?.id, detalhe?.placa, podeFinanceiro],
    enabled: Boolean(detalhe),
    queryFn: async () => {
      const filtros = [`veiculo_id.eq.${detalhe!.id}`];
      if (detalhe!.placa) filtros.push(`placa.eq.${detalhe!.placa}`);
      const { data, error } = await (supabase as any)
        .from(origemOS(podeFinanceiro))
        .select(
          podeFinanceiro
            ? "id, data, descricao, servico, valor, valor_scanner, usou_scanner, pago"
            : "id, data, descricao, servico, usou_scanner, pago",
        )
        .or(filtros.join(","))
        .order("data", { ascending: false });
      if (error) throw error;
      return completarOS((data ?? []) as any[]) as any[];
    },
  });

  const totalServicos = servicos.reduce(
    (a, s) => a + Number(s.valor ?? 0) + Number(s.valor_scanner ?? 0),
    0,
  );
  const pendenteServicos = servicos
    .filter((s) => !s.pago)
    .reduce((a, s) => a + Number(s.valor ?? 0) + Number(s.valor_scanner ?? 0), 0);

  async function excluir() {
    if (!excluindo) return;
    const { error } = await supabase.from("veiculos").delete().eq("id", excluindo.id);
    if (error) {
      toast.error("Não foi possível excluir o cadastro");
      return;
    }
    toast.success("Cadastro excluído");
    setExcluindo(null);
    setDetalhe(null);
    void refetch();
  }

  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? veiculos.filter((v) =>
        [v.placa, v.marca, v.modelo, v.cliente, v.nome_item, v.identificador].some((c) =>
          (c ?? "").toLowerCase().includes(termo),
        ),
      )
    : veiculos;

  const infos = (v: Veiculo) => {
    const attrs = (v.atributos ?? {}) as Record<string, unknown>;
    const base: { label: string; valor: string | null }[] = [
      { label: "Marca", valor: v.marca },
      { label: "Modelo", valor: v.modelo },
      { label: "Ano", valor: v.ano ? String(v.ano) : null },
      { label: "Cor", valor: v.cor },
      { label: "Placa", valor: v.placa },
      { label: "Identificador", valor: v.identificador },
      { label: "Quilometragem", valor: v.km != null ? String(v.km) : null },
      { label: "Combustível", valor: v.combustivel },
      { label: "Chassi", valor: v.chassi },
      { label: "Renavam", valor: v.renavam },
      { label: "Município", valor: v.municipio },
      { label: "UF", valor: v.uf },
      { label: "Cliente", valor: v.cliente },
    ];
    for (const [k, val] of Object.entries(attrs)) {
      if (val != null && String(val).trim()) base.push({ label: k, valor: String(val) });
    }
    return base.filter((i) => i.valor);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={cfg.rotuloPlural}
        subtitle={`${veiculos.length} cadastrados`}
        actions={
          <div className="flex gap-2">
            {cfg.usaPlaca && (
              <Button
                variant="outline"
                className="bg-card border-primary/20 hover:bg-card/80 hover:border-primary/40"
                onClick={() => {
                  setEditando(null);
                  setAberto(true);
                }}
              >
                <ScanLine className="h-4 w-4" /> Ler placa
              </Button>
            )}
            <Button
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              onClick={() => {
                setEditando(null);
                setAberto(true);
              }}
            >
              <Plus className="h-4 w-4" /> Novo {cfg.rotulo.toLowerCase()}
            </Button>
          </div>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/50" />
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por placa, nome, modelo ou cliente"
          className="pl-9 bg-card border-primary/10 focus-visible:ring-primary/20 focus-visible:border-primary/30 h-9 rounded-lg"
        />
      </div>

      {filtrados.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
              <Car className="h-6 w-6 text-muted-foreground" />
            </span>
            <p className="text-sm text-muted-foreground">
              Nenhum cadastro ainda. {cfg.usaPlaca ? 'Use "Ler placa" para cadastrar pela foto.' : ""}
            </p>
            <Button onClick={() => setAberto(true)}>
              <Plus /> Novo {cfg.rotulo.toLowerCase()}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((v) => (
            <Card key={v.id} className="overflow-hidden border-primary/5 hover:border-primary/20 transition-all duration-200">
              <CardContent className="p-3">
                <button
                  type="button"
                  onClick={() => setDetalhe(v)}
                  className="group flex w-full items-start gap-2 text-left"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary/20 transition-colors">
                    <Car className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-bold text-[15px] leading-tight text-foreground truncate">{rotuloItem(v)}</p>
                    <p className="text-[12px] text-muted-foreground truncate">
                      {[v.marca, v.modelo].filter(Boolean).join(" ") || "Sem modelo informado"}
                    </p>
                  </div>
                </button>

                <dl className="mt-2.5 grid grid-cols-3 gap-1.5">
                  <div className="rounded-md bg-muted/50 p-1.5 text-center flex flex-col items-center justify-center">
                    <Calendar className="h-3 w-3 text-primary mb-0.5" />
                    <dd className="text-[12px] font-bold text-foreground leading-none">{v.ano ?? "—"}</dd>
                  </div>
                  <div className="rounded-md bg-muted/50 p-1.5 text-center flex flex-col items-center justify-center">
                    <Palette className="h-3 w-3 text-primary mb-0.5" />
                    <dd className="text-[12px] font-bold text-foreground leading-none truncate w-full px-0.5">{v.cor ?? "—"}</dd>
                  </div>
                  <div className="rounded-md bg-muted/50 p-1.5 text-center border border-primary/5 flex flex-col items-center justify-center">
                    <CreditCard className="h-3 w-3 text-primary mb-0.5" />
                    <dd className="text-[12px] font-bold text-foreground leading-none">{v.placa ?? v.tipo_item ?? "—"}</dd>
                  </div>
                </dl>

                <div className="mt-3 flex gap-1.5">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 flex-1 text-[12px] font-medium bg-primary/5 hover:bg-primary/10 text-primary border-none"
                    onClick={() => setDetalhe(v)}
                  >
                    <Wrench className="h-3.5 w-3.5 mr-1.5" /> Detalhes
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 bg-muted/30 hover:bg-muted/50 text-muted-foreground"
                    onClick={() => {
                      setEditando(v);
                      setAberto(true);
                    }}
                    aria-label={`Alterar ${rotuloItem(v)}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-destructive/70 hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setExcluindo(v)}
                    aria-label={`Excluir ${rotuloItem(v)}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={Boolean(detalhe)} onOpenChange={(v) => !v && setDetalhe(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detalhe ? rotuloItem(detalhe) : ""}</DialogTitle>
            <DialogDescription>
              {[detalhe?.marca, detalhe?.modelo].filter(Boolean).join(" ") ||
                "Dados do cadastro e serviços realizados"}
            </DialogDescription>
          </DialogHeader>

          {detalhe && (
            <>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {infos(detalhe).map((i) => (
                  <div key={i.label} className="rounded-lg bg-muted p-3">
                    <dt className="text-[11px] text-muted-foreground capitalize">{i.label}</dt>
                    <dd className="text-sm font-semibold break-words">{i.valor}</dd>
                  </div>
                ))}
              </dl>

              <div className="rounded-xl border border-border p-4">
                <div className="flex flex-wrap justify-between gap-3 text-sm">
                  <span>
                    <strong>{servicos.length}</strong> serviços
                  </span>
                  <span>
                    Total: <strong>{brl(totalServicos)}</strong>
                  </span>
                  <span className={pendenteServicos > 0 ? "text-destructive" : "text-success"}>
                    Pendente: <strong>{brl(pendenteServicos)}</strong>
                  </span>
                </div>

                {servicos.length === 0 ? (
                  <p className="mt-3 text-sm text-muted-foreground">
                    Nenhum serviço lançado para este cadastro.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-sm">
                    {servicos.map((s) => (
                      <li
                        key={s.id}
                        className="flex justify-between gap-3 border-b border-border pb-2 last:border-0"
                      >
                        <span className="text-muted-foreground">
                          {dataBr(s.data)} · {s.servico || s.descricao}
                          {s.usou_scanner ? " · scanner" : ""}
                        </span>
                        <span className={s.pago ? "text-success" : "text-destructive"}>
                          {brl(Number(s.valor ?? 0) + Number(s.valor_scanner ?? 0))}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditando(detalhe);
                    setDetalhe(null);
                    setAberto(true);
                  }}
                >
                  <Pencil /> Alterar cadastro
                </Button>
                <Button variant="destructive" onClick={() => setExcluindo(detalhe)}>
                  <Trash2 /> Excluir
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(excluindo)} onOpenChange={(v) => !v && setExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Excluir {excluindo ? rotuloItem(excluindo) : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              O cadastro será removido. Os lançamentos de serviço continuam salvos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void excluir()}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <LeituraPlacaDialog
        open={aberto}
        onOpenChange={(v) => {
          setAberto(v);
          if (!v) setEditando(null);
        }}
        segmento={contexto?.organizacao_segmento ?? null}
        veiculoInicial={editando}
        onSalvo={() => void refetch()}
      />
    </div>
  );
}
