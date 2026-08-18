import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Car, ScanLine, Pencil, Trash2, Wrench } from "lucide-react";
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
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Veiculo = Tables<"veiculos">;

export const Route = createFileRoute("/veiculos")({
  head: () => ({
    meta: [
      { title: "Veículos | Kevin Car" },
      {
        name: "description",
        content:
          "Cadastro de veículos da oficina com leitura automática de placa por foto, dados do veículo e histórico de serviços.",
      },
      { property: "og:title", content: "Veículos | Kevin Car" },
      {
        property: "og:description",
        content: "Leia a placa pela câmera e cadastre o veículo automaticamente.",
      },
    ],
  }),
  component: VeiculosPage,
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const dataBr = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
};

function VeiculosPage() {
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
    queryKey: ["servicos-veiculo", detalhe?.placa],
    enabled: Boolean(detalhe?.placa),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lancamentos")
        .select("id, data, descricao, servico, valor, valor_scanner, usou_scanner, pago")
        .eq("placa", detalhe!.placa)
        .order("data", { ascending: false });
      if (error) throw error;
      return data ?? [];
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
      toast.error("Não foi possível excluir o veículo");
      return;
    }
    toast.success("Veículo excluído");
    setExcluindo(null);
    setDetalhe(null);
    void refetch();
  }

  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? veiculos.filter((v) =>
        [v.placa, v.marca, v.modelo, v.cliente].some((c) => (c ?? "").toLowerCase().includes(termo)),
      )
    : veiculos;

  const infos = (v: Veiculo) =>
    [
      { label: "Marca", valor: v.marca },
      { label: "Modelo", valor: v.modelo },
      { label: "Ano", valor: v.ano ? String(v.ano) : null },
      { label: "Cor", valor: v.cor },
      { label: "Combustível", valor: v.combustivel },
      { label: "Categoria", valor: v.categoria },
      { label: "Chassi", valor: v.chassi },
      { label: "Renavam", valor: v.renavam },
      { label: "Município", valor: v.municipio },
      { label: "UF", valor: v.uf },
      { label: "Cliente", valor: v.cliente },
    ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Veículos"
        subtitle={`${veiculos.length} veículos cadastrados`}
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setEditando(null);
                setAberto(true);
              }}
            >
              <ScanLine /> Ler placa
            </Button>
            <Button
              onClick={() => {
                setEditando(null);
                setAberto(true);
              }}
            >
              <Plus /> Novo veículo
            </Button>
          </div>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por placa, modelo ou cliente"
          className="pl-9"
        />
      </div>

      {filtrados.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
              <Car className="h-6 w-6 text-muted-foreground" />
            </span>
            <p className="text-sm text-muted-foreground">
              Nenhum veículo cadastrado. Use "Ler placa" para cadastrar pela foto.
            </p>
            <Button onClick={() => setAberto(true)}>
              <ScanLine /> Ler placa
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((v) => (
            <Card key={v.id}>
              <CardContent className="p-5">
                <button
                  type="button"
                  onClick={() => setDetalhe(v)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-success">
                    <Car className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-bold tracking-wide text-foreground">{v.placa}</p>
                    <p className="text-sm text-muted-foreground">
                      {[v.marca, v.modelo].filter(Boolean).join(" ") || "Sem modelo informado"}
                    </p>
                  </div>
                </button>

                <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-muted p-2">
                    <dt className="text-[11px] text-muted-foreground">Ano</dt>
                    <dd className="text-sm font-semibold">{v.ano ?? "—"}</dd>
                  </div>
                  <div className="rounded-lg bg-muted p-2">
                    <dt className="text-[11px] text-muted-foreground">Cor</dt>
                    <dd className="text-sm font-semibold">{v.cor ?? "—"}</dd>
                  </div>
                  <div className="rounded-lg bg-muted p-2">
                    <dt className="text-[11px] text-muted-foreground">UF</dt>
                    <dd className="text-sm font-semibold">{v.uf ?? "—"}</dd>
                  </div>
                </dl>

                {v.cliente && (
                  <p className="mt-3 text-xs text-muted-foreground">Cliente: {v.cliente}</p>
                )}

                <div className="mt-4 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => setDetalhe(v)}>
                    <Wrench /> Detalhes
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditando(v);
                      setAberto(true);
                    }}
                    aria-label={`Alterar veículo ${v.placa}`}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => setExcluindo(v)}
                    aria-label={`Excluir veículo ${v.placa}`}
                  >
                    <Trash2 />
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
            <DialogTitle>{detalhe?.placa}</DialogTitle>
            <DialogDescription>
              {[detalhe?.marca, detalhe?.modelo].filter(Boolean).join(" ") ||
                "Dados do veículo e serviços realizados"}
            </DialogDescription>
          </DialogHeader>

          {detalhe && (
            <>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {infos(detalhe).map((i) => (
                  <div key={i.label} className="rounded-lg bg-muted p-3">
                    <dt className="text-[11px] text-muted-foreground">{i.label}</dt>
                    <dd className="text-sm font-semibold break-words">{i.valor || "—"}</dd>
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
                    Nenhum serviço lançado para esta placa.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-sm">
                    {servicos.map((s) => (
                      <li key={s.id} className="flex justify-between gap-3 border-b border-border pb-2 last:border-0">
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
                  <Pencil /> Alterar veículo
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
            <AlertDialogTitle>Excluir veículo {excluindo?.placa}?</AlertDialogTitle>
            <AlertDialogDescription>
              O cadastro do veículo será removido. Os lançamentos de serviço continuam salvos.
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
        veiculoInicial={editando}
        onSalvo={() => void refetch()}
      />
    </div>
  );
}
