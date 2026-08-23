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
  MoreHorizontal,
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


import { cn } from "@/lib/utils";
import { lerPreferencia, gravarPreferencia } from "@/lib/marca";
import { configSegmento } from "@/lib/segmento-item";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizacao } from "@/lib/servicos-catalogo";
import {
  calcularResumo,
  variacao,
  type Despesa,
  type ItemFinanceiro,
} from "@/lib/financeiro";
import { useAcesso } from "@/hooks/use-acesso";
import { completarOS, origemOS } from "@/lib/os-consulta";
import { Sparkline } from "@/components/dashboard/sparkline";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer
} from "recharts";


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
      { title: "Dashboard | Gestor Pro" },
      {
        name: "description",
        content:
          "Painel de gestão do seu negócio: faturamento do dia, serviços em andamento e itens em atendimento.",
      },
      { property: "og:title", content: "Dashboard | Gestor Pro" },
      {
        property: "og:description",
        content: "Faturamento, ordens de serviço e atendimentos em andamento em um só painel.",
      },
    ],
  }),
  component: Dashboard,
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const ORDEM_PREF = "dashboard-kpi-order";


const valorTotal = (l: { valor?: number | null; valor_scanner?: number | null }) =>
  Number(l.valor ?? 0) + Number(l.valor_scanner ?? 0);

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

  const { temRecurso, contexto, pode } = useAcesso();
  const podeFinanceiro = pode("financeiro.ver");

  const { data: lancamentos = [] } = useQuery({
    queryKey: ["lancamentos", podeFinanceiro],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from(origemOS(podeFinanceiro))
        .select("*");
      if (error) throw error;
      return completarOS((data ?? []) as any[]) as any[];
    },
  });

  const { data: itensFin = [] } = useQuery({
    enabled: podeFinanceiro,
    queryKey: ["lancamento-itens-todos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lancamento_itens")
        .select("lancamento_id, nome, tipo, valor, quantidade, custo_unitario");
      if (error) throw error;
      return (data ?? []) as unknown as ItemFinanceiro[];
    },
  });

  const cfgItem = configSegmento((contexto as any)?.organizacao_segmento);
  const financeiroAvancado = temRecurso("financeiro_avancado");

  const { data: despesasTodas = [] } = useQuery({
    enabled: financeiroAvancado && podeFinanceiro,
    queryKey: ["despesas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("despesas").select("*");
      if (error) throw error;
      return (data ?? []) as unknown as Despesa[];
    },
  });

  const { data: organizacao } = useOrganizacao();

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


  const dbFiltrados = useMemo(() => {
    if (!range) return lancamentos;
    return lancamentos.filter((l) => {
      const date = parseISODate(l.data);
      if (!date) return false;
      return isWithinInterval(date, range);
    });
  }, [lancamentos, range]);

  const faturamentoMensal = useMemo(() => {
    const meses: { dia: string; valor: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const ref = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
      const valor = dbFiltrados
        .filter((l) => {
          const d = parseISODate(l.data);
          return (
            !!d && d.getMonth() === ref.getMonth() && d.getFullYear() === ref.getFullYear()
          );
        })
        .reduce((a, l) => a + valorTotal(l), 0);
      meses.push({ dia: format(ref, "MMM", { locale: ptBR }), valor });
    }
    return meses;
  }, [dbFiltrados, hoje]);

  const maxValor = Math.max(...faturamentoMensal.map((d) => d.valor), 1);

  const totalGeral = dbFiltrados.reduce((a, l) => a + valorTotal(l), 0);
  const pendente = dbFiltrados
    .filter((l) => !l.pago)
    .reduce((a, l) => a + valorTotal(l), 0);
  const recebido = totalGeral - pendente;

  const totalServicos = dbFiltrados.length;
  const totalScanner = dbFiltrados.reduce((a, l) => a + Number(l.valor_scanner ?? 0), 0);

  const emAndamento = useMemo(
    () =>
      dbFiltrados.filter((l) =>
        ["aprovado", "em_servico", "aguardando_peca"].includes(String(l.status ?? "")),
      ),
    [dbFiltrados],
  );

  const ultimos = useMemo(() => {
    return dbFiltrados
      .map((l) => ({
        id: l.id,
        data: format(parseISODate(l.data) ?? new Date(), "dd/MM"),
        descricao: l.descricao,
        tipo: "Serviço" as const,
        valor: Number(l.valor ?? 0),
        pago: l.pago,
        date: parseISODate(l.data),
      }))
      .filter((r) => r.date)
      .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))
      .slice(0, 10);
  }, [dbFiltrados]);

  const faturadoHoje = useMemo(() => {
    return lancamentos
      .filter((l) => {
        const d = parseISODate(l.data);
        return d ? isSameDay(d, hoje) : false;
      })
      .reduce((a, l) => a + Number(l.valor ?? 0) + Number(l.valor_scanner ?? 0), 0);
  }, [lancamentos, hoje]);


  const despesasFiltradas = useMemo(() => {
    if (!range) return despesasTodas;
    return despesasTodas.filter((d) => {
      const date = parseISODate(d.data);
      return !!date && isWithinInterval(date, range);
    });
  }, [despesasTodas, range]);

  const resumo = useMemo(
    () => calcularResumo(dbFiltrados, itensFin, despesasFiltradas),
    [dbFiltrados, itensFin, despesasFiltradas],
  );

  const mesPassado = useMemo(() => {
    const ref = subMonths(hoje, 1);
    const faixa = { start: startOfMonth(ref), end: endOfMonth(ref) };
    const os = lancamentos.filter((l) => {
      const d = parseISODate(l.data);
      return !!d && isWithinInterval(d, faixa);
    });
    const desp = despesasTodas.filter((d) => {
      const date = parseISODate(d.data);
      return !!date && isWithinInterval(date, faixa);
    });
    return calcularResumo(os, itensFin, desp);
  }, [lancamentos, itensFin, despesasTodas, hoje]);

  const mesAtualResumo = useMemo(() => {
    const faixa = { start: startOfMonth(hoje), end: endOfMonth(hoje) };
    const os = lancamentos.filter((l) => {
      const d = parseISODate(l.data);
      return !!d && isWithinInterval(d, faixa);
    });
    const desp = despesasTodas.filter((d) => {
      const date = parseISODate(d.data);
      return !!date && isWithinInterval(date, faixa);
    });
    return calcularResumo(os, itensFin, desp);
  }, [lancamentos, itensFin, despesasTodas, hoje]);

  const meta = Number(organizacao?.meta_faturamento_mensal ?? 0);
  const varFaturamento = variacao(mesAtualResumo.faturamento, mesPassado.faturamento);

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
          sparkline: faturamentoMensal.slice(-5),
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
          sparkline: faturamentoMensal,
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
          sub: range
            ? `${format(range.start, "dd/MM/yyyy")} a ${format(range.end, "dd/MM/yyyy")}`
            : "Todo o período",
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
        {
          id: "veiculos",
          label: `${cfgItem.rotuloPlural} em andamento`,
          valor: String(emAndamento.length),
          sub: "Ordens abertas no período",
          icon: Car,
          tone: "primary",
        },
        {
          id: "despesas",
          label: "Despesas",
          valor: brl(resumo.despesas),
          sub: despesasTodas.length === 0 ? "Nenhuma despesa lançada" : "No período",
          icon: AlertTriangle,
          tone: "accent",
        },
        {
          id: "resultado",
          label: "Resultado estimado",
          valor: brl(resumo.resultado),
          sub: "Faturamento - custo de peças - despesas",
          icon: DollarSign,
          tone: "primary",
          sparkline: faturamentoMensal.map(d => ({ ...d, valor: d.valor * 0.7 })),
        },
        {
          id: "ticket",
          label: "Ticket médio",
          valor: brl(resumo.ticketMedio),
          sub: `${resumo.quantidade} OS no período`,
          icon: Wrench,
          tone: "warning",
        },
        {
          id: "meta",
          label: "Meta do mês",
          valor: meta > 0 ? brl(meta) : "Não definida",
          sub:
            meta > 0
              ? `${Math.round((mesAtualResumo.faturamento / meta) * 100)}% atingido`
              : "Defina em Configurações",
          icon: LayoutGrid,
          tone: "accent",
        },
        {
          id: "comparacao",
          label: "Faturamento x mês anterior",
          valor:
            varFaturamento == null
              ? "Sem base"
              : `${varFaturamento >= 0 ? "+" : ""}${varFaturamento.toFixed(1)}%`,
          sub: `Mês anterior: ${brl(mesPassado.faturamento)}`,
          icon: varFaturamento != null && varFaturamento < 0 ? ArrowDown : ArrowUp,
          tone: "primary",
        },
      ] as const,
    [
      faturadoHoje,
      hoje,
      totalGeral,
      range,
      recebido,
      totalServicos,
      pendente,
      totalScanner,
      resumo,
      meta,
      mesAtualResumo,
      mesPassado,
      varFaturamento,
      cfgItem,
      emAndamento,
      despesasTodas,
      faturamentoMensal,
    ],
  );

  const ordemPadrao = useMemo(() => kpis.map((k) => k.id), [kpis]);
  const [ordem, setOrdem] = useState<string[]>(() => kpis.map((k) => k.id));
  const [editando, setEditando] = useState(false);
  const [arrastando, setArrastando] = useState<string | null>(null);

  useEffect(() => {
    try {
      const salvo = lerPreferencia(ORDEM_PREF);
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
      gravarPreferencia(ORDEM_PREF, JSON.stringify(nova));
    } catch {
      /* ignore */
    }
  }

  const idsOrdenados = useMemo(() => {
    const validos = ordem.filter((id) => ordemPadrao.includes(id as (typeof ordemPadrao)[number]));
    const faltando = ordemPadrao.filter((id) => !validos.includes(id));
    return [...validos, ...faltando];
  }, [ordem, ordemPadrao]);

  // Cards avançados exigem o recurso financeiro_avancado; faturado/recebido/pendente
  // continuam visíveis em qualquer plano.
  const KPIS_AVANCADOS = ["despesas", "resultado", "ticket", "meta", "comparacao"];
  // Sem "financeiro.ver" o painel mostra apenas indicadores operacionais.
  const KPIS_FINANCEIROS = [
    "hoje",
    "faturamento",
    "recebido",
    "pendente",
    "scanner",
    "despesas",
    "resultado",
    "ticket",
    "meta",
    "comparacao",
  ];
  const kpisOrdenados = useMemo(
    () =>
      idsOrdenados
        .map((id) => kpis.find((k) => k.id === id)!)
        .filter(Boolean)
        .filter((k) => financeiroAvancado || !KPIS_AVANCADOS.includes(k.id))
        .filter((k) => podeFinanceiro || !KPIS_FINANCEIROS.includes(k.id)),
    [idsOrdenados, kpis, financeiroAvancado, podeFinanceiro],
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

  const conteudoCalendario = (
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
        defaultMonth={(campoData === "inicio" ? selecionado?.from : selecionado?.to) ?? hoje}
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
  );

  function abrirCalendario() {
    setCampoData("inicio");
    setRascunho(undefined);
    setCalendarOpen(true);
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={
          <span className="hidden sm:inline">
            {range
              ? `Período: ${format(range.start, "dd/MM/yyyy")} a ${format(range.end, "dd/MM/yyyy")}`
              : "Visão geral do negócio — todo o período"}
          </span>
        }
        actions={
          <>
            {/* Mobile: dois botões de ícone + menu */}
            <div className="flex items-center gap-2 sm:hidden">
              <Button asChild size="icon" aria-label="Nova ordem">
                <Link to="/ordens">
                  <Plus className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="warning"
                size="icon"
                aria-label="Avisar prontos"
                onClick={() => toast.info("Notificações por WhatsApp em breve")}
              >
                <Bell className="h-4 w-4" />
              </Button>

              <Popover
                open={calendarOpen}
                onOpenChange={(aberto) => {
                  setCalendarOpen(aberto);
                  if (!aberto) setRascunho(undefined);
                }}
              >
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon" aria-label="Mais opções">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuItem onSelect={(e: Event) => { e.preventDefault(); abrirCalendario(); }}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      Período · {labelFiltro}
                    </DropdownMenuItem>
                    {range && (
                      <DropdownMenuItem onSelect={() => limparFiltro()}>
                        <X className="mr-2 h-4 w-4" />
                        Limpar período
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onSelect={() => setEditando((v) => !v)}>
                      {editando ? (
                        <Check className="mr-2 h-4 w-4" />
                      ) : (
                        <LayoutGrid className="mr-2 h-4 w-4" />
                      )}
                      {editando ? "Salvar layout" : "Editar layout"}
                    </DropdownMenuItem>
                    {editando && (
                      <DropdownMenuItem onSelect={() => restaurarPadrao()}>
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Layout padrão
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
                <PopoverTrigger asChild>
                  <span className="block h-0 w-0" aria-hidden="true" />
                </PopoverTrigger>
                {conteudoCalendario}
              </Popover>
            </div>

            {/* Desktop */}
            <div className="hidden flex-wrap gap-2 sm:flex">
              <Popover
                open={calendarOpen}
                onOpenChange={(aberto) => {
                  setCalendarOpen(aberto);
                  if (aberto) setCampoData("inicio");
                  else setRascunho(undefined);
                }}
              >
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-9 gap-2 rounded-full border-primary/20 hover:border-primary/50">
                    <CalendarIcon className="h-4 w-4" />
                    <span className="text-sm font-medium">{labelFiltro}</span>
                  </Button>
                </PopoverTrigger>
                {conteudoCalendario}
              </Popover>

              {range && (
                <Button variant="ghost" size="icon" onClick={limparFiltro} aria-label="Limpar filtro de data" className="h-9 w-9 rounded-full hover:bg-destructive/10 hover:text-destructive">
                  <X className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant={editando ? "default" : "outline"}
                onClick={() => setEditando((v) => !v)}
                className="h-9 gap-2 rounded-full border-primary/20 hover:border-primary/50"
              >
                {editando ? <Check className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
                <span className="text-sm font-medium">{editando ? "Salvar layout" : "Editar layout"}</span>
              </Button>
              {editando && (
                <Button variant="outline" onClick={restaurarPadrao} className="h-9 gap-2 rounded-full">
                  <RotateCcw className="h-4 w-4" /> <span className="text-sm">Padrão</span>
                </Button>
              )}
              <Button
                variant="warning"
                onClick={() => toast.info("Notificações por WhatsApp em breve")}
                className="h-9 gap-2 rounded-full shadow-sm transition-transform active:scale-95"
              >
                <Bell className="h-4 w-4" /> <span className="text-sm font-medium">Avisar prontos</span>
              </Button>
              <Button asChild className="h-9 gap-2 rounded-full bg-success shadow-sm hover:bg-success/90 transition-transform active:scale-95">
                <Link to="/ordens">
                  <Plus className="h-4 w-4" /> <span className="text-sm font-medium">Nova ordem</span>
                </Link>
              </Button>
            </div>
          </>
        }
      />


      {editando && (
        <p className="text-xs text-muted-foreground">
          Arraste os cards pela alça ou use as setas para reordenar. A ordem fica salva neste
          dispositivo.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpisOrdenados.map((kpi, index) => {
          const hasSparkline = "sparkline" in kpi && !!kpi.sparkline;
          const isLarge = kpi.id === "faturamento";

          return (
            <Card
              key={kpi.id}
              className={cn(
                "group relative overflow-hidden border-border/70 bg-card/50 shadow-sm backdrop-blur-sm transition-all hover:shadow-md",
                isLarge && "sm:col-span-2 xl:col-span-2",
                editando && "cursor-move ring-1 ring-dashed ring-primary/40"
              )}
              draggable={editando}
              onDragStart={() => setArrastando(kpi.id)}
              onDragOver={(e) => {
                if (editando) e.preventDefault();
              }}
              onDrop={() => soltarEm(kpi.id)}
            >
              <CardContent className="relative flex flex-col gap-3 p-4 sm:p-5">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">
                      {kpi.label}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <p className={cn(
                        "truncate font-bold tracking-tight text-foreground drop-shadow-sm",
                        isLarge ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
                      )}>
                        {kpi.valor}
                      </p>
                    </div>
                  </div>
                  {!editando && (
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl shadow-inner transition-colors",
                        kpi.tone === "primary"
                          ? "bg-success/15 text-success"
                          : kpi.tone === "warning"
                            ? "bg-warning/15 text-warning-foreground"
                            : "bg-accent/15 text-accent-foreground",
                      )}
                    >
                      <kpi.icon className="h-5 w-5" strokeWidth={2.5} />
                    </div>
                  )}
                  {editando && (
                    <GripVertical className="h-5 w-5 shrink-0 text-muted-foreground/50" />
                  )}
                </div>

                {hasSparkline && (
                  <div className="mt-2 h-10 w-full opacity-60 transition-opacity group-hover:opacity-100">
                    <Sparkline
                      data={(kpi as any).sparkline}
                      color={
                        kpi.tone === "primary" ? "var(--primary)" :
                        kpi.tone === "warning" ? "var(--warning)" :
                        "var(--accent-foreground)"
                      }
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <p className="truncate text-xs text-muted-foreground/70">{kpi.sub}</p>
                  {editando && (
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => mover(index, -1)}
                        aria-label="Mover para trás"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => mover(index, 1)}
                        aria-label="Mover para frente"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}

      </div>



      <div className="grid gap-4 lg:grid-cols-3">
        {podeFinanceiro && (
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-lg font-bold">Faturamento</CardTitle>
              <CardDescription>Evolução financeira do período</CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={faturamentoMensal} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                  <XAxis
                    dataKey="dia"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    tickFormatter={(value) => `R$ ${value / 1000}k`}
                  />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length && payload[0]?.payload) {
                        return (
                          <div className="rounded-lg border border-border bg-background p-3 shadow-xl backdrop-blur-md">
                            <p className="mb-1 text-xs font-medium text-muted-foreground">{payload[0].payload.dia}</p>
                            <p className="text-sm font-bold text-primary">
                              {brl(Number(payload[0].value ?? 0))}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}

                  />
                  <Area
                    type="monotone"
                    dataKey="valor"
                    stroke="var(--primary)"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#chartGradient)"
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        )}

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Últimos serviços</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ultimos.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum serviço no período selecionado.</p>
            )}
            {ultimos.map((s) => (
              <div key={s.id} className="group/item relative rounded-2xl border border-border/50 bg-background/40 p-4 transition-colors hover:bg-background/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-tight text-muted-foreground">{s.data}</span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm",
                      s.pago
                        ? "bg-success/15 text-success"
                        : "bg-destructive/15 text-destructive"
                    )}
                  >
                    {s.pago ? "Concluído" : "Pendente"}
                  </span>
                </div>
                <p className="mt-2 text-sm font-semibold leading-tight text-foreground group-hover/item:text-primary transition-colors">{s.descricao}</p>
                <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-muted-foreground/80">
                  <span>{s.tipo}</span>
                  {podeFinanceiro && (
                    <>
                      <span className="h-1 w-1 rounded-full bg-border" />
                      <span className="font-bold text-foreground/80">{brl(s.valor)}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
            <Link
              to="/ordens"
              className="inline-flex w-full items-center justify-center pt-2 text-[13px] font-bold text-primary transition-opacity hover:opacity-80"
            >
              Ver todos os registros →
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{cfgItem.rotuloPlural} em atendimento</CardTitle>
        </CardHeader>
        {emAndamento.length === 0 ? (
          <CardContent className="flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border/60 bg-background/30 py-10 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted/50">
              <Car className="h-6 w-6 text-muted-foreground/40" />
            </div>
            <p className="text-sm font-semibold text-muted-foreground/60">
              Nenhum registro em atendimento
            </p>
          </CardContent>
        ) : (
          <CardContent className="space-y-3">
            {emAndamento.slice(0, 10).map((l) => (
              <div
                key={l.id}
                className="group/item flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-background/40 p-4 transition-colors hover:bg-background/80"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground group-hover/item:text-primary transition-colors">{l.descricao}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-muted-foreground/80">
                    {[l.veiculo, l.placa].filter(Boolean).join(" · ") || "Sem item vinculado"}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] font-bold tracking-tight text-muted-foreground/60">
                  {format(parseISODate(l.data) ?? new Date(), "dd/MM")}
                </span>
              </div>
            ))}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
