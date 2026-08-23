/**
 * Demonstração do produto com DADOS FICTÍCIOS.
 * Nenhum dado real de cliente ou organização pode entrar aqui.
 */
import { Camera, CheckCircle2, DollarSign, Package, Wrench, ArrowUpRight, TrendingUp } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const KPIS = [
  { rotulo: "Recebido no mês", valor: 18420, icone: DollarSign, variacao: "+12.5%" },
  { rotulo: "A receber", valor: 3260, icone: CheckCircle2, variacao: "-2.1%" },
  { rotulo: "Ticket médio", valor: 412, icone: Wrench, variacao: "+5.4%" },
];

const ORDENS = [
  { numero: "OS 1042", cliente: "Marina Alves", item: "Civic 2016", status: "Em serviço", valor: 780, cor: "text-primary bg-primary/10 border-primary/20" },
  { numero: "OS 1041", cliente: "Escola Vila Nova", item: "Bicicleta urbana", status: "Orçamento", valor: 240, cor: "text-warning bg-warning/10 border-warning/20" },
  { numero: "OS 1040", cliente: "Paulo Freitas", item: "Ar-condicionado split", status: "Finalizado", valor: 390, cor: "text-[#22C55E] bg-[#22C55E]/10 border-[#22C55E]/20" },
];

const PRODUTOS = [
  { nome: "Óleo 5W30 (1L)", saldo: 12, minimo: 6, status: "Ideal" },
  { nome: "Pastilha de freio", saldo: 3, minimo: 4, status: "Baixo" },
  { nome: "Filtro de ar", saldo: 9, minimo: 5, status: "Ideal" },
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
    <div className={cn("min-w-0 transition-all hover:scale-[1.01]", className)}>
      <div className="overflow-hidden rounded-[2rem] border border-white/5 bg-[#06150D]/80 backdrop-blur-xl shadow-2xl">
        <div className="flex items-center gap-1.5 border-b border-white/5 bg-white/5 px-4 py-3">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F57]" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" aria-hidden />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28C840]" aria-hidden />
          </div>
          <span className="ml-4 truncate text-[10px] font-black uppercase tracking-widest text-[#9CA9A1] opacity-60">{rotulo}</span>
        </div>
        <div className="p-4 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

export function Demonstracao() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)] lg:items-start">
      <Moldura rotulo="Software Gestor Pro">
        <div className="space-y-6">
          <div className="grid items-stretch gap-4 sm:grid-cols-3">
            {KPIS.map((kpi) => (
              <Card
                key={kpi.rotulo}
                className="group relative h-full overflow-hidden border-white/5 bg-white/5 transition-all hover:border-primary/30"
              >
                <CardContent className="flex flex-col p-4">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-[#9CA9A1]">
                    <span>{kpi.rotulo}</span>
                    <kpi.icone className="h-3.5 w-3.5 text-primary opacity-60 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <p className="text-xl font-black text-[#F8FAF9]">{brl(kpi.valor)}</p>
                    <span className={cn(
                      "text-[9px] font-bold px-1.5 py-0.5 rounded-md",
                      kpi.variacao.startsWith("+") ? "text-[#22C55E] bg-[#22C55E]/10" : "text-destructive bg-destructive/10"
                    )}>
                      {kpi.variacao}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-white/5 bg-white/5 overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between p-4 pb-2">
              <CardTitle className="text-xs font-black uppercase tracking-widest text-[#F8FAF9]">Ordens de Serviço</CardTitle>
              <Badge variant="outline" className="text-[9px] font-black uppercase tracking-widest border-primary/20 text-primary">Ao Vivo</Badge>
            </CardHeader>
            <CardContent className="space-y-2 p-4">
              {ORDENS.map((os) => (
                <div
                  key={os.numero}
                  className="group flex items-center justify-between gap-4 rounded-xl border border-white/5 bg-[#020806]/40 p-3 transition-all hover:border-primary/20 hover:bg-[#020806]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-black text-[#F8FAF9]">{os.numero}</span>
                      <span className="h-1 w-1 rounded-full bg-[#9CA9A1] opacity-30" />
                      <span className="truncate text-[11px] font-semibold text-[#9CA9A1]">{os.cliente}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] font-medium text-[#9CA9A1] opacity-60">{os.item}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className={cn("text-[9px] font-black border uppercase px-2 py-0.5", os.cor)}>
                      {os.status}
                    </Badge>
                    <span className="text-[11px] font-black text-[#F8FAF9]">{brl(os.valor)}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="border-white/5 bg-white/5">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#F8FAF9]">
                  <Package className="h-3.5 w-3.5 text-primary" />
                  Estoque Crítico
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 p-4">
                {PRODUTOS.filter(p => p.saldo < p.minimo + 2).map((p) => (
                  <div key={p.nome} className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-semibold text-[#9CA9A1]">
                      <span>{p.nome}</span>
                      <span className={p.saldo < p.minimo ? "text-warning" : "text-primary"}>
                        {p.saldo} un · min {p.minimo}
                      </span>
                    </div>
                    <Progress value={Math.min(100, (p.saldo / (p.minimo * 2)) * 100)} className="h-1 bg-white/5" />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-white/5 bg-white/5">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#F8FAF9]">
                  <TrendingUp className="h-3.5 w-3.5 text-[#22C55E]" />
                  Desempenho
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="flex items-center gap-3 rounded-xl border border-[#22C55E]/10 bg-[#22C55E]/5 p-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#22C55E]/10">
                    <ArrowUpRight className="h-4 w-4 text-[#22C55E]" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-[#9CA9A1]">Meta Mensal</p>
                    <p className="text-sm font-black text-[#F8FAF9]">84% Concluído</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between text-[9px] font-black uppercase text-[#9CA9A1]">
                    <span>Faturamento</span>
                    <span>R$ 22.000,00</span>
                  </div>
                  <Progress value={84} className="h-1 bg-white/5" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Moldura>

      <Moldura rotulo="App Celular" className="mx-auto w-full max-w-[320px]">
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-primary/5 p-4 transition-all hover:bg-primary/10">
            <div className="absolute -right-4 -top-4 h-16 w-16 bg-primary/20 blur-2xl" />
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-primary">Serviço Atual</span>
              <Badge variant="outline" className="border-primary/30 text-primary text-[8px] font-black uppercase">OS 1042</Badge>
            </div>
            <p className="mt-2 text-sm font-black text-[#F8FAF9]">Marina Alves · Civic 2016</p>
            <div className="mt-3 grid gap-1.5">
              <div className="flex items-center gap-2 rounded-lg bg-white/5 p-2 transition-all hover:bg-white/10">
                <div className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                <span className="text-[10px] font-semibold text-[#9CA9A1]">Troca de óleo</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg bg-white/5 p-2 transition-all hover:bg-white/10">
                <div className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                <span className="text-[10px] font-semibold text-[#9CA9A1]">Pastilhas de freio</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#9CA9A1]">Total</span>
              <span className="text-base font-black text-[#F8FAF9]">{brl(780)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/5 bg-white/5 p-3 text-center transition-all hover:border-primary/20">
              <Camera className="mx-auto h-4 w-4 text-primary opacity-60" />
              <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-[#9CA9A1]">8 Fotos</p>
            </div>
            <div className="rounded-xl border border-[#22C55E]/20 bg-[#22C55E]/5 p-3 text-center transition-all hover:border-[#22C55E]/40">
              <CheckCircle2 className="mx-auto h-4 w-4 text-[#22C55E]" />
              <p className="mt-1 text-[10px] font-black uppercase tracking-wider text-[#22C55E]">Aprovado</p>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#06150D] to-[#020806] border border-primary/20 p-4 shadow-xl">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              <p className="text-[10px] font-black uppercase tracking-widest text-primary">Portal do Cliente</p>
            </div>
            <p className="text-[11px] font-semibold leading-relaxed text-[#9CA9A1]">
              O cliente recebe o orçamento por WhatsApp e aprova tudo pelo celular.
            </p>
          </div>
        </div>
      </Moldura>
    </div>
  );
}
