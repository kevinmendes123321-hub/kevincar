import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { UpsellCard } from "@/components/recurso-gate";
import { useAcesso } from "@/hooks/use-acesso";
import { useQuery } from "@tanstack/react-query";
import {
  format,
  parse,
  isValid,
  isWithinInterval,
  startOfDay,
  endOfDay,
  startOfMonth,
  endOfMonth,
  subMonths,
} from "date-fns";
import { 
  BarChart3, 
  Calendar, 
  CircleDollarSign, 
  Clock, 
  Package, 
  Wallet, 
  ClipboardList, 
  FileText, 
  CheckCircle2, 
  Wrench, 
  Settings, 
  TrendingUp, 
  CreditCard,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { DespesasPainel } from "@/components/despesas-painel";
import { ClientesDevendo, type Devedor } from "@/components/clientes-devendo";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizacao } from "@/lib/servicos-catalogo";
import {
  brl,
  calcularResumo,
  contaComoReceita,
  rankingServicos,
  valorOS,
  variacao,
  type Despesa,
  type ItemFinanceiro,
  type OsFinanceira,
} from "@/lib/financeiro";

export const Route = createFileRoute("/relatorios")({
  head: () => ({
    meta: [
      { title: "Financeiro | Gestor Pro" },
      {
        name: "description",
        content:
          "Fechamento do período, despesas, resultado estimado, ticket médio e clientes devendo.",
      },
      { property: "og:title", content: "Financeiro | Gestor Pro" },
      {
        property: "og:description",
        content: "Faturamento, despesas e resultado estimado da oficina.",
      },
    ],
  }),
  component: RelatoriosPage,
});

function parseISODate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const dia = value.slice(0, 10);
  const d = parse(dia, "yyyy-MM-dd", new Date());
  return isValid(d) ? d : null;
}

const noPeriodo = (data: string, inicio: Date, fim: Date) => {
  const d = parseISODate(data);
  return !!d && isWithinInterval(d, { start: startOfDay(inicio), end: endOfDay(fim) });
};

function RelatoriosPage() {
  const hoje = useMemo(() => new Date(), []);
  const [inicio, setInicio] = useState(format(startOfMonth(hoje), "yyyy-MM-dd"));
  const [fim, setFim] = useState(format(hoje, "yyyy-MM-dd"));

  const { data: org } = useOrganizacao();
  const { temRecurso, pode } = useAcesso();
  const podeFinanceiro = pode("financeiro.ver");
  const avancado = temRecurso("financeiro_avancado");

  const { data: lancamentos = [] } = useQuery({
    enabled: podeFinanceiro,
    queryKey: ["lancamentos"],
    queryFn: async () => {
      const { data, error } = await supabase.from("lancamentos").select("*");
      if (error) throw error;
      return (data ?? []) as unknown as (OsFinanceira & {
        numero: number | null;
        cliente_id: string | null;
        descricao: string;
      })[];
    },
  });

  const { data: itens = [] } = useQuery({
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

  const { data: despesas = [] } = useQuery({
    enabled: avancado && podeFinanceiro,
    queryKey: ["despesas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("despesas").select("*").order("data", {
        ascending: false,
      });
      if (error) throw error;
      return (data ?? []) as unknown as Despesa[];
    },
  });

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("clientes").select("id, nome, telefone");
      if (error) throw error;
      return data ?? [];
    },
  });

  const de = parseISODate(inicio) ?? startOfMonth(hoje);
  const ate = parseISODate(fim) ?? hoje;

  const osPeriodo = useMemo(
    () => lancamentos.filter((l) => noPeriodo(l.data, de, ate)),
    [lancamentos, de, ate],
  );
  const despesasPeriodo = useMemo(
    () => despesas.filter((d) => noPeriodo(d.data, de, ate)),
    [despesas, de, ate],
  );

  const resumo = useMemo(
    () => calcularResumo(osPeriodo, itens, despesasPeriodo),
    [osPeriodo, itens, despesasPeriodo],
  );

  // Comparação mês atual x mês anterior
  const mesAtual = { de: startOfMonth(hoje), ate: endOfMonth(hoje) };
  const anterior = subMonths(hoje, 1);
  const mesAnterior = { de: startOfMonth(anterior), ate: endOfMonth(anterior) };

  const resumoMes = (faixa: { de: Date; ate: Date }) =>
    calcularResumo(
      lancamentos.filter((l) => noPeriodo(l.data, faixa.de, faixa.ate)),
      itens,
      despesas.filter((d) => noPeriodo(d.data, faixa.de, faixa.ate)),
    );

  const atual = useMemo(() => resumoMes(mesAtual), [lancamentos, itens, despesas, hoje]);
  const passado = useMemo(() => resumoMes(mesAnterior), [lancamentos, itens, despesas, hoje]);

  const meta = Number(
    (org as { meta_faturamento_mensal?: number | null } | null | undefined)
      ?.meta_faturamento_mensal ?? 0,
  );

  const devedores: Devedor[] = useMemo(() => {
    const mapa = new Map(clientes.map((c) => [c.id, c]));
    return osPeriodo
      .filter((l) => contaComoReceita(l.status) && !l.pago && valorOS(l) > 0)
      .map((l) => {
        const c = l.cliente_id ? mapa.get(l.cliente_id) : undefined;
        return {
          id: l.id,
          numero: l.numero ?? null,
          cliente: c?.nome ?? l.descricao ?? "Cliente não informado",
          telefone: c?.telefone ?? null,
          data: l.data,
          total: valorOS(l),
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [osPeriodo, clientes]);

  const ranking = useMemo(() => rankingServicos(osPeriodo, itens), [osPeriodo, itens]);
  const maisRealizados = [...ranking].sort((a, b) => b.quantidade - a.quantidade).slice(0, 5);
  const maiorFaturamento = [...ranking].sort((a, b) => b.valor - a.valor).slice(0, 5);

  const linhasBasicas: { label: string; valor: string; destaque?: boolean; icone: any }[] = [
    { label: "Faturado", valor: brl(resumo.faturamento), destaque: true, icone: CircleDollarSign },
    { label: "Recebido", valor: brl(resumo.recebido), icone: CheckCircle2 },
    { label: "Pendente", valor: brl(resumo.pendente), icone: Clock },
    { label: "Ordens de serviço", valor: String(resumo.quantidade), icone: ClipboardList },
  ];

  const linhasEsquerda: { label: string; valor: string; destaque?: boolean; icone: any }[] = [
    { label: "Faturamento", valor: brl(resumo.faturamento), destaque: true, icone: CircleDollarSign },
    { label: "Pendente", valor: brl(resumo.pendente), icone: Clock },
    { label: "Peças vendidas", valor: brl(resumo.pecasVendidas), icone: Package },
    { label: "Despesas", valor: brl(resumo.despesas), icone: Wallet },
    { label: "Ordens de serviço", valor: String(resumo.quantidade), icone: ClipboardList },
    {
      label: "Em orçamento (não conta no faturamento)",
      valor: `${brl(resumo.emOrcamentoValor)} · ${resumo.emOrcamentoQtd} OS`,
      icone: FileText,
    },
  ];

  const linhasDireita: { label: string; valor: string; destaque?: boolean; icone: any }[] = [
    { label: "Recebido", valor: brl(resumo.recebido), icone: CheckCircle2 },
    { label: "Mão de obra", valor: brl(resumo.maoDeObra), icone: Wrench },
    { label: "Custo das peças", valor: brl(resumo.custoPecas), icone: Settings },
    { label: "Resultado estimado", valor: brl(resumo.resultado), destaque: true, icone: TrendingUp },
    { label: "Ticket médio", valor: brl(resumo.ticketMedio), icone: CreditCard },
  ];

  const comparacoes: { label: string; atual: number; anterior: number; moeda?: boolean }[] = [
    { label: "Faturamento", atual: atual.faturamento, anterior: passado.faturamento, moeda: true },
    { label: "Recebido", atual: atual.recebido, anterior: passado.recebido, moeda: true },
    { label: "Ticket médio", atual: atual.ticketMedio, anterior: passado.ticketMedio, moeda: true },
    { label: "Ordens de serviço", atual: atual.quantidade, anterior: passado.quantidade },
  ];

  const diasNoMes = endOfMonth(hoje).getDate();
  const diasRestantes = Math.max(diasNoMes - hoje.getDate() + 1, 1);
  const faltaMeta = Math.max(meta - atual.faturamento, 0);

  if (!podeFinanceiro) {
    return (
      <div className="space-y-4">
        <PageHeader title="Financeiro" subtitle="Fechamento, despesas e resultado da oficina" />
        <Card>
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <p className="text-sm font-semibold text-foreground">Acesso restrito</p>
            <p className="text-sm text-muted-foreground">
              Seu perfil não tem permissão para ver dados financeiros. Peça ao responsável pela
              empresa para liberar o acesso.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Financeiro" subtitle="Fechamento, despesas e resultado da oficina" />

      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
          <div className="space-y-1.5">
            <Label>Início</Label>
            <Input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Fim</Label>
            <Input type="date" value={fim} onChange={(e) => setFim(e.target.value)} />
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setInicio(format(hoje, "yyyy-MM-dd"));
              setFim(format(hoje, "yyyy-MM-dd"));
            }}
          >
            Hoje
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setInicio(format(startOfMonth(hoje), "yyyy-MM-dd"));
              setFim(format(hoje, "yyyy-MM-dd"));
            }}
          >
            Mês atual
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Fechamento do período</CardTitle>
          <p className="text-sm text-muted-foreground">
            Orçamentos, recusados e cancelados não entram no faturamento.
          </p>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {(avancado ? linhas : linhasBasicas).map((l) => (
            <div
              key={l.label}
              className={`flex items-center justify-between rounded-md px-3 py-2 ${
                l.destaque ? "bg-muted font-semibold" : ""
              }`}
            >
              <span className="text-sm text-muted-foreground">{l.label}</span>
              <span className="text-sm">{l.valor}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {!avancado && (
        <UpsellCard feature="financeiro_avancado" titulo="Financeiro avançado" />
      )}

      {avancado && meta > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Meta do mês</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            <div className="flex justify-between rounded-md px-3 py-2">
              <span className="text-sm text-muted-foreground">Meta</span>
              <span className="text-sm">{brl(meta)}</span>
            </div>
            <div className="flex justify-between rounded-md px-3 py-2">
              <span className="text-sm text-muted-foreground">Atingido</span>
              <span className="text-sm">
                {brl(atual.faturamento)} ({Math.round((atual.faturamento / meta) * 100)}%)
              </span>
            </div>
            <div className="flex justify-between rounded-md px-3 py-2">
              <span className="text-sm text-muted-foreground">Falta</span>
              <span className="text-sm">{brl(faltaMeta)}</span>
            </div>
            <div className="flex justify-between rounded-md px-3 py-2">
              <span className="text-sm text-muted-foreground">
                Média por dia ({diasRestantes} dia(s))
              </span>
              <span className="text-sm">{brl(faltaMeta / diasRestantes)}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {avancado && (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mês atual x mês anterior</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {comparacoes.map((c) => {
            const v = variacao(c.atual, c.anterior);
            const fmt = (n: number) => (c.moeda ? brl(n) : String(n));
            return (
              <div key={c.label} className="rounded-md px-3 py-2">
                <p className="text-sm text-muted-foreground">{c.label}</p>
                <p className="text-sm">
                  {fmt(c.atual)}{" "}
                  <span className="text-muted-foreground">· anterior {fmt(c.anterior)}</span>
                </p>
                <p
                  className={`text-xs ${
                    v == null ? "text-muted-foreground" : v >= 0 ? "text-success" : "text-destructive"
                  }`}
                >
                  {v == null
                    ? "Sem base de comparação no mês anterior"
                    : `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`}
                </p>
              </div>
            );
          })}
        </CardContent>
      </Card>
      )}

      {avancado && <DespesasPainel despesas={despesasPeriodo} />}

      {avancado && (
        <ClientesDevendo devedores={devedores} empresa={org?.nome ?? "Nossa oficina"} />
      )}

      {avancado && (
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Serviços mais realizados</CardTitle>
          </CardHeader>
          <CardContent>
            {maisRealizados.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">Sem dados no período.</p>
            ) : (
              <div className="divide-y">
                {maisRealizados.map((s) => (
                  <div key={s.nome} className="flex justify-between py-2 text-sm">
                    <span className="truncate">{s.nome}</span>
                    <span className="text-muted-foreground">{s.quantidade}x</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Serviços que mais faturaram</CardTitle>
          </CardHeader>
          <CardContent>
            {maiorFaturamento.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">Sem dados no período.</p>
            ) : (
              <div className="divide-y">
                {maiorFaturamento.map((s) => (
                  <div key={s.nome} className="flex justify-between py-2 text-sm">
                    <span className="truncate">{s.nome}</span>
                    <span className="text-muted-foreground">{brl(s.valor)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      )}
    </div>
  );
}
