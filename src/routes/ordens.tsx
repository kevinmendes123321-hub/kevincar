import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, AlertCircle, Plus, Search, Wallet, Wrench, CalendarDays, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { brl, servicosAgosto, servicosJunho, servicosJulho, type ServicoAgosto } from "@/lib/mock-data";
import { cn } from "@/lib/utils";


export const Route = createFileRoute("/ordens")({
  head: () => ({
    meta: [
      { title: "Serviços realizados | Barrão Auto Elétrica" },
      {
        name: "description",
        content:
          "Controle dos serviços realizados na Barrão Auto Elétrica, com valores recebidos e pendentes.",
      },
      { property: "og:title", content: "Serviços realizados | Barrão Auto Elétrica" },
      {
        property: "og:description",
        content: "Lançamentos por data, valores de serviço, scanner e status de pagamento.",
      },
    ],
  }),
  component: ServicosPage,
});

type Filtro = "todos" | "pagos" | "pendentes";
type Mes = "junho/2026" | "julho/2026" | "agosto/2026";

const meses: { value: Mes; label: string; dados: ServicoAgosto[] }[] = [
  { value: "junho/2026", label: "Junho/2026", dados: servicosJunho },
  { value: "julho/2026", label: "Julho/2026", dados: servicosJulho },
  { value: "agosto/2026", label: "Agosto/2026", dados: servicosAgosto },
];

function ServicosPage() {
  const [mes, setMes] = useState<Mes>("junho/2026");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");

  const dados = meses.find((m) => m.value === mes)!.dados;

  const total = dados.reduce((s, i) => s + i.valor, 0);
  const recebido = dados.filter((i) => i.pago).reduce((s, i) => s + i.valor, 0);
  const pendente = total - recebido;

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return dados.filter((i) => {
      const okBusca = !termo || i.descricao.toLowerCase().includes(termo) || i.data.includes(termo);
      const okFiltro =
        filtro === "todos" || (filtro === "pagos" ? i.pago : !i.pago);
      return okBusca && okFiltro;
    });
  }, [busca, filtro, dados]);

  const grupos = useMemo(() => {
    const mapa = new Map<string, typeof dados>();
    for (const item of lista) {
      const atual = mapa.get(item.data) ?? [];
      atual.push(item);
      mapa.set(item.data, atual);
    }
    return [...mapa.entries()];
  }, [lista]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Serviços realizados"
        subtitle={`${dados.length} lançamentos em ${meses.find((m) => m.value === mes)?.label}`}
        actions={
          <Button>
            <Plus /> Novo lançamento
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Wallet} label="Total faturado" valor={brl(total)} tone="default" />
        <Kpi icon={CheckCircle2} label="Recebido" valor={brl(recebido)} tone="success" />
        <Kpi icon={AlertCircle} label="Pendente" valor={brl(pendente)} tone="danger" />
        <Kpi icon={Wrench} label="Serviços" valor={String(dados.length)} tone="default" />
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por veículo, serviço ou data"
                className="pl-9"
              />
            </div>
            <Select value={mes} onValueChange={(v) => setMes(v as Mes)}>
              <SelectTrigger className="w-[160px]">
                <CalendarDays className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Mês" />
              </SelectTrigger>
              <SelectContent>
                {meses.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              {(["todos", "pagos", "pendentes"] as const).map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant={filtro === f ? "default" : "outline"}
                  onClick={() => setFiltro(f)}
                  className="capitalize"
                >
                  {f}
                </Button>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {grupos.map(([data, itens]) => (
                  <Fragment key={data}>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableCell colSpan={3} className="font-semibold">
                        {data}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {brl(itens.reduce((s, i) => s + i.valor, 0))}
                      </TableCell>
                      <TableCell />
                    </TableRow>
                    {itens.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-muted-foreground">{item.data}</TableCell>
                        <TableCell className="font-medium">{item.descricao}</TableCell>
                        <TableCell className="text-muted-foreground">{item.tipo}</TableCell>
                        <TableCell className="text-right tabular-nums">{brl(item.valor)}</TableCell>
                        <TableCell className="text-right">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
                              item.pago
                                ? "bg-primary/15 text-success"
                                : "bg-destructive/10 text-destructive",
                            )}
                          >
                            {item.pago ? <CheckCircle2 className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}
                            {item.pago ? "Pago" : "Pendente"}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </Fragment>
                ))}
                {grupos.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                      Nenhum lançamento encontrado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  valor,
  tone,
}: {
  icon: React.ElementType;
  label: string;
  valor: string;
  tone: "default" | "success" | "danger";
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-xl",
            tone === "success" && "bg-primary/15 text-success",
            tone === "danger" && "bg-destructive/10 text-destructive",
            tone === "default" && "bg-muted text-foreground",
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="text-xl font-bold tabular-nums">{valor}</p>
        </div>
      </CardContent>
    </Card>
  );
}
