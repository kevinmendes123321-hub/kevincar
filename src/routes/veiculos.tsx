import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Car, ScanLine } from "lucide-react";
import { useState } from "react";

import { LeituraPlacaDialog } from "@/components/leitura-placa-dialog";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/veiculos")({
  head: () => ({
    meta: [
      { title: "Veículos | Barrão Auto Elétrica" },
      {
        name: "description",
        content:
          "Cadastro de veículos da oficina com leitura automática de placa por foto, dados do veículo e histórico de serviços.",
      },
      { property: "og:title", content: "Veículos | Barrão Auto Elétrica" },
      {
        property: "og:description",
        content: "Leia a placa pela câmera e cadastre o veículo automaticamente.",
      },
    ],
  }),
  component: VeiculosPage,
});

function VeiculosPage() {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");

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

  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? veiculos.filter((v) =>
        [v.placa, v.marca, v.modelo, v.cliente].some((c) => (c ?? "").toLowerCase().includes(termo)),
      )
    : veiculos;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Veículos"
        subtitle={`${veiculos.length} veículos cadastrados`}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setAberto(true)}>
              <ScanLine /> Ler placa
            </Button>
            <Button onClick={() => setAberto(true)}>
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
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-success">
                    <Car className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-bold tracking-wide text-foreground">{v.placa}</p>
                    <p className="text-sm text-muted-foreground">
                      {[v.marca, v.modelo].filter(Boolean).join(" ") || "Sem modelo informado"}
                    </p>
                  </div>
                </div>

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
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <LeituraPlacaDialog open={aberto} onOpenChange={setAberto} onSalvo={() => void refetch()} />
    </div>
  );
}
