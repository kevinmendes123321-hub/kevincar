import { createFileRoute, Link } from "@tanstack/react-router";
import { Car, DollarSign, Wrench, CheckCircle2, Plus, Bell } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { faturamentoSemana, servicosDoDia, veiculos } from "@/lib/mock-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard | Barrão Auto Elétrica" },
      {
        name: "description",
        content:
          "Painel de gestão da Barrão Auto Elétrica: faturamento do dia, serviços em andamento e veículos na oficina.",
      },
      { property: "og:title", content: "Dashboard | Barrão Auto Elétrica" },
      {
        property: "og:description",
        content: "Faturamento, ordens de serviço e veículos em andamento em um só painel.",
      },
    ],
  }),
  component: Dashboard,
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function Dashboard() {
  const maxValor = Math.max(...faturamentoSemana.map((d) => d.valor));
  const emAndamento = veiculos.filter((v) => v.status === "Em serviço").length;
  const prontos = veiculos.filter((v) => v.status === "Pronto").length;

  const kpis = [
    { label: "Faturamento do dia", valor: brl(4120), sub: "+18% vs. ontem", icon: DollarSign, tone: "primary" },
    { label: "Serviços do dia", valor: String(servicosDoDia.length), sub: "2 finalizados", icon: Wrench, tone: "warning" },
    { label: "Veículos em andamento", valor: String(emAndamento), sub: "1 aguardando peça", icon: Car, tone: "accent" },
    { label: "Prontos para entrega", valor: String(prontos), sub: "Avisar por WhatsApp", icon: CheckCircle2, tone: "primary" },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Visão geral da oficina — segunda-feira, 17 de agosto"
        actions={
          <>
            <Button variant="warning">
              <Bell /> Avisar prontos
            </Button>
            <Button>
              <Plus /> Nova ordem
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Card key={kpi.label} className="border-border/70 shadow-sm">
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {kpi.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-foreground">{kpi.valor}</p>
                <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
              </div>
              <span
                className={
                  kpi.tone === "primary"
                    ? "flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-success"
                    : kpi.tone === "warning"
                      ? "flex h-10 w-10 items-center justify-center rounded-xl bg-warning/25 text-warning-foreground"
                      : "flex h-10 w-10 items-center justify-center rounded-xl bg-accent/20 text-accent-foreground"
                }
              >
                <kpi.icon className="h-5 w-5" />
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Faturamento da semana</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex h-52 items-end gap-3">
              {faturamentoSemana.map((d) => (
                <div key={d.dia} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {(d.valor / 1000).toFixed(1)}k
                  </span>
                  <div
                    className="w-full rounded-t-lg bg-primary transition-all"
                    style={{ height: `${(d.valor / maxValor) * 140}px` }}
                  />
                  <span className="text-xs text-muted-foreground">{d.dia}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Serviços do dia</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {servicosDoDia.map((s) => (
              <div key={s.id} className="rounded-xl border border-border bg-background/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">{s.id}</span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="mt-1 text-sm text-foreground">{s.servico}</p>
                <p className="text-xs text-muted-foreground">
                  {s.veiculo} · {s.mecanico}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Veículos na oficina</CardTitle>
          <Button variant="outline" size="sm" asChild>
            <Link to="/veiculos">Ver todos</Link>
          </Button>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {veiculos.slice(0, 6).map((v) => (
            <div key={v.id} className="rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-foreground">{v.placa}</p>
                <StatusBadge status={v.status} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {v.marca} {v.modelo} · {v.ano}
              </p>
              <p className="text-xs text-muted-foreground">{v.cliente}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
