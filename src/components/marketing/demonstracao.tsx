/**
 * Demonstração do produto com DADOS FICTÍCIOS.
 * Nenhum dado real de cliente ou organização pode entrar aqui.
 */
import { Camera, CheckCircle2, DollarSign, Package, Wrench } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const KPIS = [
  { rotulo: "Recebido no mês", valor: 18420, icone: DollarSign },
  { rotulo: "A receber", valor: 3260, icone: CheckCircle2 },
  { rotulo: "Ticket médio", valor: 412, icone: Wrench },
];

const ORDENS = [
  { numero: "OS 1042", cliente: "Marina Alves", item: "Civic 2016", status: "Em serviço", valor: 780 },
  { numero: "OS 1041", cliente: "Escola Vila Nova", item: "Bicicleta urbana", status: "Aguardando aprovação", valor: 240 },
  { numero: "OS 1040", cliente: "Paulo Freitas", item: "Ar-condicionado split", status: "Entregue", valor: 390 },
];

const PRODUTOS = [
  { nome: "Óleo 5W30 (1L)", saldo: 12, minimo: 6 },
  { nome: "Pastilha de freio", saldo: 3, minimo: 4 },
  { nome: "Filtro de ar", saldo: 9, minimo: 5 },
];

function Moldura({
  children,
  rotulo,
  className,
}: {
  children: React.ReactNode;
  rotulo: string;
  className?: string;
}) {
  return (
    <div className={className ? `min-w-0 ${className}` : "min-w-0"}>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/60 px-3 py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" aria-hidden />
          <span className="h-2.5 w-2.5 rounded-full bg-warning/70" aria-hidden />
          <span className="h-2.5 w-2.5 rounded-full bg-success/70" aria-hidden />
          <span className="ml-2 truncate text-xs text-muted-foreground">{rotulo}</span>
        </div>
        <div className="p-3 sm:p-4">{children}</div>
      </div>
    </div>
  );
}

export function Demonstracao() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:items-start">
      <Moldura rotulo="Painel do Gestor Pro — dados de demonstração">
        <div className="space-y-4">
          <div className="grid items-stretch gap-3 sm:grid-cols-3 sm:gap-4">
            {KPIS.map((kpi) => (
              <Card
                key={kpi.rotulo}
                className="flex h-full min-w-0 overflow-hidden border-border/70"
                style={{ containerType: "inline-size" }}
              >
                <CardContent className="flex min-w-0 flex-1 flex-col overflow-hidden p-3 sm:p-4">
                  <div className="flex min-w-0 items-start gap-1.5 text-[11px] leading-tight text-muted-foreground sm:min-h-[2.05rem]">
                    <kpi.icone className="mt-px h-3.5 w-3.5 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 break-words">{kpi.rotulo}</span>
                  </div>
                  <p
                    className="mt-auto min-w-0 overflow-hidden whitespace-nowrap pt-1 font-bold leading-tight tracking-tight text-foreground"
                    style={{ fontSize: "clamp(0.62rem, 10.5cqi, 1.05rem)" }}
                  >
                    {brl(kpi.valor)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-border/70">
            <CardHeader className="p-3 pb-0">
              <CardTitle className="text-sm">Ordens de serviço</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-3">
              {ORDENS.map((os) => (
                <div
                  key={os.numero}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border/70 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {os.numero} · {os.cliente}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">{os.item}</p>
                  </div>
                  <div className="flex min-w-0 shrink-0 items-center gap-2">
                    <Badge variant="secondary" className="max-w-[9rem] truncate text-[11px]">
                      {os.status}
                    </Badge>
                    <span className="whitespace-nowrap text-sm font-semibold text-foreground">
                      {brl(os.valor)}
                    </span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/70">
            <CardHeader className="p-3 pb-0">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Package className="h-4 w-4 text-primary" aria-hidden />
                Estoque
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-3">
              {PRODUTOS.map((p) => (
                <div key={p.nome} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-foreground">{p.nome}</span>
                    <span
                      className={
                        p.saldo < p.minimo ? "font-semibold text-warning" : "text-muted-foreground"
                      }
                    >
                      {p.saldo} un · mínimo {p.minimo}
                    </span>
                  </div>
                  <Progress value={Math.min(100, (p.saldo / (p.minimo * 2)) * 100)} className="h-1.5" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </Moldura>

      <Moldura rotulo="No celular" className="mx-auto w-full max-w-[300px]">
        <div className="space-y-3">
          <Card className="border-border/70">
            <CardContent className="p-3">
              <p className="text-xs text-muted-foreground">OS 1042 · Marina Alves</p>
              <p className="text-sm font-semibold text-foreground">Civic 2016 · Em serviço</p>
              <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>Troca de óleo e filtro</span>
                  <span>{brl(180)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pastilha de freio (2 un)</span>
                  <span>{brl(600)}</span>
                </div>
              </div>
              <div className="mt-2 flex justify-between border-t border-border pt-2 text-sm font-bold text-foreground">
                <span>Total</span>
                <span>{brl(780)}</span>
              </div>
            </CardContent>
          </Card>
          <Card className="border-border/70">
            <CardContent className="flex items-center gap-2 p-3 text-xs text-muted-foreground">
              <Camera className="h-4 w-4 text-primary" aria-hidden />
              3 fotos anexadas ao serviço
            </CardContent>
          </Card>
          <Card className="border-primary/40 bg-primary/5">
            <CardContent className="p-3 text-xs text-foreground">
              <p className="font-semibold">Portal do cliente</p>
              <p className="mt-1 text-muted-foreground">
                O cliente acompanha e aprova o orçamento por um link seguro.
              </p>
            </CardContent>
          </Card>
        </div>
      </Moldura>
    </div>
  );
}
