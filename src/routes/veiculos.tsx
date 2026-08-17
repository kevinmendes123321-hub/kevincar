import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Pencil, Trash2, Car } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { veiculos } from "@/lib/mock-data";

export const Route = createFileRoute("/veiculos")({
  head: () => ({
    meta: [
      { title: "Veículos | Barrão Auto Elétrica" },
      {
        name: "description",
        content: "Cadastro de veículos da oficina com placa, modelo, quilometragem e situação atual do serviço.",
      },
      { property: "og:title", content: "Veículos | Barrão Auto Elétrica" },
      {
        property: "og:description",
        content: "Acompanhe placa, modelo, KM e status de cada veículo na oficina.",
      },
    ],
  }),
  component: VeiculosPage,
});

function VeiculosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Veículos"
        subtitle={`${veiculos.length} veículos cadastrados`}
        actions={
          <Button>
            <Plus /> Novo veículo
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Buscar por placa, modelo ou cliente" className="pl-9" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {veiculos.map((v) => (
          <Card key={v.id}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-success">
                    <Car className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-bold tracking-wide text-foreground">{v.placa}</p>
                    <p className="text-sm text-muted-foreground">
                      {v.marca} {v.modelo}
                    </p>
                  </div>
                </div>
                <StatusBadge status={v.status} />
              </div>

              <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-muted p-2">
                  <dt className="text-[11px] text-muted-foreground">Ano</dt>
                  <dd className="text-sm font-semibold">{v.ano}</dd>
                </div>
                <div className="rounded-lg bg-muted p-2">
                  <dt className="text-[11px] text-muted-foreground">KM</dt>
                  <dd className="text-sm font-semibold">{v.km.toLocaleString("pt-BR")}</dd>
                </div>
                <div className="rounded-lg bg-muted p-2">
                  <dt className="text-[11px] text-muted-foreground">OS abertas</dt>
                  <dd className="text-sm font-semibold">{v.status === "Entregue" ? 0 : 1}</dd>
                </div>
              </dl>

              <p className="mt-3 text-xs text-muted-foreground">Cliente: {v.cliente}</p>

              <div className="mt-4 flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  Ver histórico
                </Button>
                <Button variant="warning" size="icon" aria-label="Editar veículo">
                  <Pencil />
                </Button>
                <Button variant="destructive" size="icon" aria-label="Excluir veículo">
                  <Trash2 />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
