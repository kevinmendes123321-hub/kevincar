import { useEffect, useMemo, useState } from "react";
import type { DateRange } from "react-day-picker";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Car,
  DollarSign,
  Wrench,
  AlertTriangle,
  Plus,
  Bell,
  Laptop,
  CalendarIcon,
  X,
  GripVertical,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  Check,
  RotateCcw,
  Sun,
} from "lucide-react";
import {
  format,
  parse,
  isWithinInterval,
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  subMonths,
  subDays,
  isSameDay,
  isValid,
} from "date-fns";
import { ptBR } from "date-fns/locale";


import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";
import {
  servicosAgosto,
  servicosJulho,
  servicosJunho,
} from "@/lib/mock-data";

export const Route = createFileRoute("/")({
  validateSearch: (search) => {
    const result: { inicio?: string; fim?: string; tudo?: string } = {};
    if (typeof search["inicio"] === "string") result.inicio = search["inicio"];
    if (typeof search["fim"] === "string") result.fim = search["fim"];
    if (typeof search["tudo"] === "string") result.tudo = search["tudo"];
    return result;
  },

  head: () => ({
    meta: [
      { title: "Dashboard | Kevin Car" },
      {
        name: "description",
        content:
          "Painel de gestão da Kevin Car: faturamento do dia, serviços em andamento e veículos na oficina.",
      },
      { property: "og:title", content: "Dashboard | Kevin Car" },
      {
        property: "og:description",
        content: "Faturamento, ordens de serviço e veículos em andamento em um só painel.",
      },
    ],
  }),
  component: Dashboard,
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const ORDEM_KEY = "kevincar:dashboard-kpi-order";


const meses = [
  { label: "Junho", dados: servicosJunho },
  { label: "Julho", dados: servicosJulho },
  { label: "Agosto", dados: servicosAgosto },
];

const total = (dados: { valor: number }[]) => dados.reduce((a, s) => a + s.valor, 0);

const valorTotal = (l: { valor?: number | null; valor_scanner?: number | null }) =>
  Number(l.valor ?? 0) + Number(l.valor_scanner ?? 0);

function parseMockDate(value: string): Date | null {
  // Mock dates are in DD/MM format, assume year 2026
  const [dia, mes] = value.split("/");
  if (!dia || !mes || dia === "00") return null;
  const date = parse(`${dia}/${mes}/2026`, "dd/MM/yyyy", new Date());
  return isValid(date) ? date : null;
}

function parseISODate(value: string): Date | null {
  if (!value) return null;
  // Date-only strings must be read as local days, not UTC midnight.
  const somenteDia = value.slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(somenteDia)) {
    const date = parse(somenteDia, "yyyy-MM-dd", new Date());
    return isValid(date) ? date : null;
  }
  const date = new Date(value);
  return isValid(date) ? date : null;
}

function Dashboard() {
  const navigate = useNavigate({ from: "/" });
  const search = useSearch({ from: "/" });

  const { data: lancamentos = [] } = useQuery({
    queryKey: ["lancamentos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lancamentos").select("*");
      if (error) throw error;
      return data ?? [];
    },
  });

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [rascunho, setRascunho] = useState<DateRange | undefined>(undefined);
  const [campoData, setCampoData] = useState<"inicio" | "fim">("inicio");

  const inicio = search["inicio"] ? parseISODate(search["inicio"]) : null;
  const fim = search["fim"] ? parseISODate(search["fim"]) : null;

  const hoje = useMemo(() => new Date(), []);
  const mostrarTudo = search["tudo"] === "1";

  const range = useMemo(() => {
    if (inicio && fim) {
      return { start: startOfDay(inicio), end: endOfDay(fim) };
    }
    if (mostrarTudo) return undefined;
    return { start: startOfMonth(hoje), end: endOfDay(hoje) };
  }, [inicio, fim, mostrarTudo, hoje]);


  const todosMock = useMemo(() => meses.flatMap((m) => m.dados), []);

  const mockFiltrados = useMemo(() => {
    if (!range) return todosMock;
    return todosMock.filter((s) => {
      const date = parseMockDate(s.data);
      if (!date) return false;
      return isWithinInterval(date, range);
    });
  }, [todosMock, range]);

  const dbFiltrados = useMemo(() => {
    if (!range) return lancamentos;
    return lancamentos.filter((l) => {
      const date = parseISODate(l.data);
      if (!date) return false;
      return isWithinInterval(date, range);
    });
  }, [lancamentos, range]);

  const faturamentoMensal = useMemo(() => {
    const labels = ["Junho", "Julho", "Agosto"];
    return labels.map((label, idx) => {
      const month = idx + 6; // June = 6
      const mockTotal = mockFiltrados
        .filter((s) => parseMockDate(s.data)?.getMonth() === month)
        .reduce((a, s) => a + s.valor, 0);
      const dbTotal = dbFiltrados
        .filter((l) => parseISODate(l.data)?.getMonth() === month)
        .reduce((a, l) => a + valorTotal(l), 0);
      return { dia: label, valor: mockTotal + dbTotal };
    });
  }, [mockFiltrados, dbFiltrados]);

  const maxValor = Math.max(...faturamentoMensal.map((d) => d.valor), 1);

  const totalBanco = dbFiltrados.reduce((a, l) => a + valorTotal(l), 0);
  const totalMock = total(mockFiltrados);
  const totalGeral = totalMock + totalBanco;
  const pendente =
    total(mockFiltrados.filter((s) => !s.pago)) +
    dbFiltrados.filter((l) => !l.pago).reduce((a, l) => a + valorTotal(l), 0);
  const recebido = totalGeral - pendente;

  const totalServicos = mockFiltrados.length + dbFiltrados.length;
  const scannerMock = mockFiltrados
    .filter((s) => `${s.tipo} ${s.descricao}`.toLowerCase().includes("scanner"))
    .reduce((a, s) => a + s.valor, 0);
  const scannerBanco = dbFiltrados.reduce((a, l) => a + Number(l.valor_scanner ?? 0), 0);
  const totalScanner = scannerMock + scannerBanco;

  const ultimos = useMemo(() => {
    const mockRows = mockFiltrados.map((s) => ({
      id: s.id,
      data: s.data,
      descricao: s.descricao,
      tipo: s.tipo,
      valor: s.valor,
      pago: s.pago,
      date: parseMockDate(s.data),
    }));
    const dbRows = dbFiltrados.map((l) => ({
      id: l.id,
      data: format(parseISODate(l.data) ?? new Date(), "dd/MM"),
      descricao: l.descricao,
      tipo: "Serviço" as const,
      valor: Number(l.valor ?? 0),
      pago: l.pago,
      date: parseISODate(l.data),
    }));
    return [...mockRows, ...dbRows]
      .filter((r) => r.date)
      .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
      .slice(0, 5);
  }, [mockFiltrados, dbFiltrados]);

  const faturadoHoje = useMemo(() => {
    const mockHoje = todosMock
      .filter((s) => {
        const d = parseMockDate(s.data);
        return d ? isSameDay(d, hoje) : false;
      })
      .reduce((a, s) => a + s.valor, 0);
    const dbHoje = lancamentos
      .filter((l) => {
        const d = parseISODate(l.data);
        return d ? isSameDay(d, hoje) : false;
      })
      .reduce((a, l) => a + Number(l.valor ?? 0) + Number(l.valor_scanner ?? 0), 0);
    return mockHoje + dbHoje;
  }, [todosMock, lancamentos, hoje]);


  const kpis = useMemo(
    () =>
      [
        {
          id: "hoje",
          label: "Faturado hoje",
          valor: brl(faturadoHoje),
          sub: format(hoje, "dd/MM/yyyy"),
          icon: Sun,
          tone: "warning",
        },
        {
          id: "faturamento",
          label: "Faturamento total",
          valor: brl(totalGeral),
          sub: range
            ? `${format(range.start, "dd/MM/yyyy")} a ${format(range.end, "dd/MM/yyyy")}`
            : "Todo o período",
          icon: DollarSign,
          tone: "primary",
        },
        {
          id: "recebido",
          label: "Recebido",
          valor: brl(recebido),
          sub: `${totalServicos} lançamentos`,
          icon: Wrench,
          tone: "warning",
        },
        { id: "pendente", label: "Pendente", valor: brl(pendente), sub: "A receber", icon: AlertTriangle, tone: "accent" },
        {
          id: "servicos",
          label: "Total de serviços",
          valor: String(totalServicos),
          sub: "Serviços realizados",
          icon: Wrench,
          tone: "primary",
        },
        {
          id: "scanner",
          label: "Arrecadado com scanner",
          valor: brl(totalScanner),
          sub: "Total em scanner",
          icon: Laptop,
          tone: "accent",
        },
        { id: "veiculos", label: "Veículos em andamento", valor: "0", sub: "Na oficina hoje", icon: Car, tone: "primary" },
      ] as const,
    [faturadoHoje, hoje, totalGeral, range, recebido, totalServicos, pendente, totalScanner],
  );

  const ordemPadrao = useMemo(() => kpis.map((k) => k.id), [kpis]);
  const [ordem, setOrdem] = useState<string[]>(() => kpis.map((k) => k.id));
  const [editando, setEditando] = useState(false);
  const [arrastando, setArrastando] = useState<string | null>(null);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(ORDEM_KEY);
      if (salvo) {
        const ids = JSON.parse(salvo) as string[];
        if (Array.isArray(ids)) setOrdem(ids.filter((id) => typeof id === "string"));
      }
    } catch {
      /* ignore */
    }
  }, []);

  function salvarOrdem(nova: string[]) {
    setOrdem(nova);
    try {
      localStorage.setItem(ORDEM_KEY, JSON.stringify(nova));
    } catch {
      /* ignore */
    }
  }

  const idsOrdenados = useMemo(() => {
    const validos = ordem.filter((id) => ordemPadrao.includes(id as (typeof ordemPadrao)[number]));
    const faltando = ordemPadrao.filter((id) => !validos.includes(id));
    return [...validos, ...faltando];
  }, [ordem, ordemPadrao]);

  const kpisOrdenados = useMemo(
    () => idsOrdenados.map((id) => kpis.find((k) => k.id === id)!).filter(Boolean),
    [idsOrdenados, kpis],
  );

  function mover(index: number, delta: number) {
    const nova = [...idsOrdenados];
    const alvo = index + delta;
    if (alvo < 0 || alvo >= nova.length) return;
    const atual = nova[index]!;
    nova[index] = nova[alvo]!;
    nova[alvo] = atual;
    salvarOrdem(nova);
  }

  function soltarEm(id: string) {
    if (!arrastando || arrastando === id) return;
    const nova = idsOrdenados.filter((i) => i !== arrastando);
    const destino = nova.indexOf(id);
    nova.splice(destino, 0, arrastando);
    salvarOrdem(nova);
    setArrastando(null);
  }

  function restaurarPadrao() {
    salvarOrdem([...ordemPadrao]);
  }

  function aplicarPeriodo(de: Date, ate: Date) {
    navigate({
      search: {
        inicio: format(de, "yyyy-MM-dd"),
        fim: format(ate, "yyyy-MM-dd"),
      },
    });
    setRascunho(undefined);
    setCalendarOpen(false);
  }

  function limparFiltro() {
    navigate({ search: { tudo: "1" } });
    setRascunho(undefined);
    setCalendarOpen(false);
  }

  const labelFiltro = range
    ? isSameDay(range.start, range.end)
      ? format(range.start, "dd/MM/yyyy")
      : `${format(range.start, "dd/MM/yyyy")} - ${format(range.end, "dd/MM/yyyy")}`
    : "Todo o período";

  const selecionado: DateRange | undefined =
    rascunho ?? (range ? { from: range.start, to: range.end } : undefined);

  function selecionarData(data: Date | undefined) {
    if (!data) return;

    if (campoData === "inicio") {
      const fimAtual = selecionado?.to;
      setRascunho({
        from: data,
        to: fimAtual && fimAtual.getTime() >= data.getTime() ? fimAtual : undefined,
      });
      setCampoData("fim");
      return;
    }

    const inicioAtual = selecionado?.from;
    if (!inicioAtual) {
      setRascunho({ from: data, to: data });
    } else if (data.getTime() < inicioAtual.getTime()) {
      setRascunho({ from: data, to: inicioAtual });
    } else {
      setRascunho({ from: inicioAtual, to: data });
    }
  }

  const atalhos: { label: string; de: Date; ate: Date }[] = [
    { label: "Hoje", de: hoje, ate: hoje },
    { label: "Ontem", de: subDays(hoje, 1), ate: subDays(hoje, 1) },
    { label: "Últimos 7 dias", de: subDays(hoje, 6), ate: hoje },
    { label: "Últimos 30 dias", de: subDays(hoje, 29), ate: hoje },
    { label: "Mês atual", de: startOfMonth(hoje), ate: hoje },
    {
      label: "Mês passado",
      de: startOfMonth(subMonths(hoje, 1)),
      ate: endOfMonth(subMonths(hoje, 1)),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={
          range
            ? `Período: ${format(range.start, "dd/MM/yyyy")} a ${format(range.end, "dd/MM/yyyy")}`
            : "Visão geral da oficina — todo o período"
        }
        actions={
          <>
            <Popover
              open={calendarOpen}
              onOpenChange={(aberto) => {
                setCalendarOpen(aberto);
                if (aberto) setCampoData("inicio");
                else setRascunho(undefined);
              }}
            >
              <PopoverTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <CalendarIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">{labelFiltro}</span>
                  <span className="sm:hidden">Período</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto max-w-[92vw] p-0" align="end">
                <div className="grid grid-cols-2 gap-2 border-b p-3">
                  {atalhos.map((a) => (
                    <Button
                      key={a.label}
                      size="sm"
                      variant="outline"
                      onClick={() => aplicarPeriodo(a.de, a.ate)}
                    >
                      {a.label}
                    </Button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 px-3 pt-3">
                  <Button
                    type="button"
                    variant={campoData === "inicio" ? "default" : "outline"}
                    className="h-auto flex-col items-start gap-0.5 py-2"
                    onClick={() => setCampoData("inicio")}
                  >
                    <span className="text-xs opacity-75">Data inicial</span>
                    <span>{selecionado?.from ? format(selecionado.from, "dd/MM/yyyy") : "Selecionar"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant={campoData === "fim" ? "default" : "outline"}
                    className="h-auto flex-col items-start gap-0.5 py-2"
                    onClick={() => setCampoData("fim")}
                  >
                    <span className="text-xs opacity-75">Data final</span>
                    <span>{selecionado?.to ? format(selecionado.to, "dd/MM/yyyy") : "Selecionar"}</span>
                  </Button>
                </div>
                <Calendar
                  mode="single"
                  month={(campoData === "inicio" ? selecionado?.from : selecionado?.to) ?? hoje}
                  onMonthChange={() => undefined}
                  selected={campoData === "inicio" ? selecionado?.from : selecionado?.to}
                  onSelect={selecionarData}
                  numberOfMonths={1}
                  locale={ptBR}
                  className="pointer-events-auto"
                />
                <div className="flex items-center justify-between gap-2 border-t p-3">
                  <Button size="sm" variant="ghost" onClick={limparFiltro}>
                    Todo o período
                  </Button>
                  <Button
                    size="sm"
                    disabled={!selecionado?.from}
                    onClick={() => {
                      if (!selecionado?.from) return;
                      aplicarPeriodo(selecionado.from, selecionado.to ?? selecionado.from);
                    }}
                  >
                    Aplicar
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            {range && (
              <Button variant="ghost" size="icon" onClick={limparFiltro} aria-label="Limpar filtro de data">
                <X className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant={editando ? "default" : "outline"}
              onClick={() => setEditando((v) => !v)}
            >
              {editando ? <Check /> : <LayoutGrid />}
              {editando ? "Salvar layout" : "Editar layout"}
            </Button>
            {editando && (
              <Button variant="outline" onClick={restaurarPadrao}>
                <RotateCcw /> Padrão
              </Button>
            )}

            <Button
              variant="warning"
              onClick={() => toast.info("Notificações por WhatsApp em breve")}
            >
              <Bell /> Avisar prontos
            </Button>
            <Button asChild>
              <Link to="/ordens">
                <Plus /> Nova ordem
              </Link>
            </Button>
          </>
        }
      />

      {editando && (
        <p className="text-xs text-muted-foreground">
          Arraste os cards pela alça ou use as setas para reordenar. A ordem fica salva neste
          dispositivo.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpisOrdenados.map((kpi, index) => (
          <Card
            key={kpi.id}
            className={`border-border/70 shadow-sm ${editando ? "cursor-move ring-1 ring-dashed ring-primary/40" : ""}`}
            draggable={editando}
            onDragStart={() => setArrastando(kpi.id)}
            onDragOver={(e) => {
              if (editando) e.preventDefault();
            }}
            onDrop={() => soltarEm(kpi.id)}
          >
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {kpi.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-foreground">{kpi.valor}</p>
                <p className="mt-1 text-xs text-muted-foreground">{kpi.sub}</p>
                {editando && (
                  <div className="mt-3 flex gap-1">
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => mover(index, -1)}
                      aria-label="Mover para trás"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="outline"
                      className="h-7 w-7"
                      onClick={() => mover(index, 1)}
                      aria-label="Mover para frente"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </div>
              {editando ? (
                <GripVertical className="h-5 w-5 shrink-0 text-muted-foreground" />
              ) : (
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
              )}
            </CardContent>
          </Card>
        ))}
      </div>


      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Faturamento por mês</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex h-52 items-end gap-3">
              {faturamentoMensal.map((d) => (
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
            <CardTitle className="text-base">Últimos serviços</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ultimos.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum serviço no período selecionado.</p>
            )}
            {ultimos.map((s) => (
              <div key={s.id} className="rounded-xl border border-border bg-background/60 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">{s.data}</span>
                  <span
                    className={
                      s.pago
                        ? "rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-success"
                        : "rounded-full bg-destructive/15 px-2 py-0.5 text-xs font-semibold text-destructive"
                    }
                  >
                    {s.pago ? "Pago" : "Pendente"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-foreground">{s.descricao}</p>
                <p className="text-xs text-muted-foreground">
                  {s.tipo} · {brl(s.valor)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Veículos na oficina</CardTitle>
        </CardHeader>
        <CardContent className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-background/60 py-8 text-center">
          <Car className="h-8 w-8 text-muted-foreground/60" />
          <p className="text-sm font-medium text-muted-foreground">Nenhum veículo na oficina no momento</p>
        </CardContent>
      </Card>
    </div>
  );
}
