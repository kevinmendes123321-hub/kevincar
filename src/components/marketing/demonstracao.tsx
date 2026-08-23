/**
 * Demonstração do produto com DADOS FICTÍCIOS.
 * Nenhum dado real de cliente ou organização pode entrar aqui.
 */
import { ArrowUpRight, CalendarDays, Link2, Package, TrendingUp } from "lucide-react";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const KPIS = [
  { rotulo: "Faturamento total", valor: 8750, variacao: "+12%", barras: [40, 55, 48, 70, 62, 85] },
  { rotulo: "Recebido", valor: 5350, variacao: "+8%", barras: [30, 42, 38, 55, 60, 72] },
  { rotulo: "A receber", valor: 3400, variacao: "+4%", barras: [22, 30, 26, 34, 30, 40] },
];

const ORDENS = [
  { numero: "OS 1042", cliente: "Marina Alves", item: "Civic 2016", status: "Em serviço", valor: 780 },
  { numero: "OS 1041", cliente: "Eduardo Silva", item: "HR-V 2018", status: "Aguardando aprovação", valor: 240 },
  { numero: "OS 1040", cliente: "Paulo Freitas", item: "Onix 2020", status: "Finalizado", valor: 390 },
];

const PRODUTOS = [
  { nome: "Óleo 5W30 (L)", saldo: 30, minimo: 10 },
  { nome: "Pastilha de freio", saldo: 5, minimo: 4 },
  { nome: "Filtro de ar", saldo: 12, minimo: 5 },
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
    <div
      className={
        "min-w-0 overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-2xl shadow-primary/5" +
        (className ? ` ${className}` : "")
      }
    >
      <div className="flex items-center gap-1.5 border-b border-primary/10 bg-muted/40 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-destructive/60" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-warning/70" aria-hidden />
        <span className="h-2.5 w-2.5 rounded-full bg-success/70" aria-hidden />
        <span className="ml-2 truncate text-xs text-muted-foreground">{rotulo}</span>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

function CartaoInterno({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={
        "rounded-xl border border-primary/10 bg-muted/25 p-4" + (className ? ` ${className}` : "")
      }
    >
      {children}
    </div>
  );
}

export function Demonstracao() {
  return (
    <div className="relative">
      <div
        className="pointer-events-none absolute -inset-10 -z-10 rounded-[3rem] bg-primary/10 blur-3xl"
        aria-hidden
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,2.05fr)_minmax(0,1fr)] xl:items-start">
        <Moldura rotulo="Painel do Gestor Pro — dados de demonstração">
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {KPIS.map((kpi) => (
                <CartaoInterno key={kpi.rotulo} className="min-w-0 p-4">
                  <p className="truncate text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                    {kpi.rotulo}
                  </p>
                  <p className="mt-1.5 whitespace-nowrap text-[1.05rem] font-extrabold tracking-tight text-foreground xl:text-xl">
                    {brl(kpi.valor)}
                  </p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div className="flex h-6 items-end gap-[3px]" aria-hidden>
                      {kpi.barras.map((h, i) => (
                        <span
                          key={i}
                          className="w-1.5 rounded-sm bg-primary/50"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                      <TrendingUp className="h-3 w-3" aria-hidden />
                      {kpi.variacao}
                    </span>
                  </div>
                </CartaoInterno>
              ))}
            </div>

            <CartaoInterno className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">Ordens de serviço</h3>
                <span className="text-xs font-medium text-primary">Ver todas</span>
              </div>
              <div className="space-y-2">
                {ORDENS.map((os) => (
                  <div
                    key={os.numero}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-primary/10 bg-card/60 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {os.numero} · {os.cliente}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{os.item}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden truncate rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary sm:inline">
                        {os.status}
                      </span>
                      <span className="whitespace-nowrap text-sm font-bold text-foreground">
                        {brl(os.valor)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CartaoInterno>

            <CartaoInterno className="p-4">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
                <Package className="h-4 w-4 text-primary" aria-hidden />
                Estoque
              </h3>
              <div className="space-y-2.5">
                {PRODUTOS.map((p) => {
                  const baixo = p.saldo <= p.minimo * 1.2;
                  const pct = Math.min(100, Math.max(8, (p.saldo / (p.minimo * 2.5)) * 100));
                  return (
                    <div key={p.nome} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-foreground">{p.nome}</span>
                        <span className={baixo ? "font-semibold text-warning" : "text-muted-foreground"}>
                          {p.saldo} un. · mínimo {p.minimo}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={`h-full rounded-full ${baixo ? "bg-warning" : "bg-primary"}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CartaoInterno>
          </div>
        </Moldura>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <Moldura rotulo="Resumo do dia">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CalendarDays className="h-4 w-4 text-primary" aria-hidden />
                23/08/2026 · Terça-feira
              </div>
              <div className="space-y-2">
                {[
                  { r: "Faturamento", v: brl(1250) },
                  { r: "Ordens", v: "8" },
                  { r: "Recebimentos", v: brl(950) },
                ].map((l) => (
                  <div
                    key={l.r}
                    className="flex items-center justify-between rounded-lg border border-primary/10 bg-muted/25 px-3 py-2"
                  >
                    <span className="text-xs text-muted-foreground">{l.r}</span>
                    <span className="text-sm font-bold text-foreground">{l.v}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-1 rounded-lg border border-primary/25 px-3 py-2 text-xs font-semibold text-primary">
                Ver detalhes
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </div>
            </div>
          </Moldura>

          <Moldura rotulo="Portal do cliente">
            <div className="space-y-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                <Link2 className="h-4 w-4 text-primary" aria-hidden />
              </div>
              <p className="text-sm font-bold text-foreground">Portal do cliente</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                O cliente acompanha e aprova orçamentos e serviços pelo link seguro.
              </p>
              <div className="flex items-center justify-center gap-1 rounded-lg border border-primary/25 px-3 py-2 text-xs font-semibold text-primary">
                Acessar portal
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </div>
            </div>
          </Moldura>
        </div>
      </div>
    </div>
  );
}
