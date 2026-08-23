import { useState } from "react";
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, Check, CreditCard, Crown, Loader2, QrCode, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { DadosCobranca } from "@/components/dados-cobranca";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAcesso } from "@/hooks/use-acesso";

import { PLANOS_VENDA } from "@/lib/vendas";
import { PLANO_LABEL, type Plano } from "@/lib/planos";
import { brl } from "@/lib/utils";

export const Route = createFileRoute("/plano")({
  head: () => ({
    meta: [
      { title: "Meu plano | Gestor Pro" },
      {
        name: "description",
        content:
          "Veja a situação da sua assinatura e escolha o plano Básico, Profissional ou Premium do Gestor Pro.",
      },
      { property: "og:title", content: "Meu plano | Gestor Pro" },
      {
        property: "og:description",
        content: "Assine o Gestor Pro e mantenha a gestão do seu negócio liberada.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (busca: Record<string, unknown>): { checkout?: string } =>
    typeof busca["checkout"] === "string" ? { checkout: busca["checkout"] as string } : {},
  component: PlanoPage,
});

function PlanoPage() {
  const { checkout } = useSearch({ from: "/plano" });
  const navigate = useNavigate();
  const {
    contexto,
    planoEfetivo,
    emTeste,
    diasTeste,
    papel,
    isSuperAdmin,
    falhou,
    carregando: carregandoAcesso,
    recarregar,
  } = useAcesso();

  const [carregando, setCarregando] = useState<Plano | null>(null);
  const [cobrancaOk, setCobrancaOk] = useState(false);
  const [forma, setForma] = useState<"cartao" | "pix">("cartao");

  const assinatura = (contexto as any)?.assinatura ?? null;
  const status: string | null = assinatura?.status ?? null;
  const ehDono = papel === "owner" || isSuperAdmin;
  const pagamentoVencido = Boolean((contexto as any)?.pagamento_vencido);
  const diasCarencia: number | null = (contexto as any)?.dias_carencia ?? null;
  const dataBr = (v: string | null | undefined) =>
    v ? new Date(`${String(v).slice(0, 10)}T00:00:00`).toLocaleDateString("pt-BR") : null;
  const ultimoPagamento = dataBr(assinatura?.ultimo_pagamento_em);
  const proximaCobranca = dataBr(assinatura?.proxima_cobranca);


  async function assinar(plano: Plano) {
    if (!cobrancaOk) {
      toast.error("Complete os dados de cobrança antes de assinar.");
      document.getElementById("cob-responsavel")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setCarregando(plano);
    try {
      await navigate({ to: "/plano/checkout", search: { plano, forma } });
    } finally {
      setCarregando(null);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Meu plano" subtitle="Gerencie sua assinatura e dados de cobrança" />

      {checkout === "sucesso" && (
        <Card className="border-primary/40">
          <CardContent className="flex items-start gap-3 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-semibold text-foreground">Pagamento em processamento</p>
              <p className="text-sm text-muted-foreground">
                Recebemos seu pagamento. Assim que a operadora confirmar, o plano é liberado
                automaticamente — pode levar alguns minutos.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
      {(checkout === "cancelado" || checkout === "expirado") && (
        <Card>
          <CardContent className="p-4 text-sm text-muted-foreground">
            {checkout === "cancelado"
              ? "O pagamento foi cancelado. Você pode escolher um plano novamente quando quiser."
              : "A página de pagamento expirou. Escolha o plano novamente para gerar um novo link."}
          </CardContent>
        </Card>
      )}

      <Card className="relative overflow-hidden border-success/20 bg-card/50 shadow-lg shadow-success/5">
        <div className="absolute -right-8 -top-8 rotate-12 opacity-[0.03]">
          <Crown className="h-48 w-48 text-success" />
        </div>
        
        <CardContent className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-success/10 shadow-inner">
            <Crown className="h-8 w-8 text-success" />
          </div>

          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-bold text-foreground">Situação atual</h3>
              {planoEfetivo && (
                <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
                  Plano {PLANO_LABEL[planoEfetivo]}
                </Badge>
              )}
            </div>
            
            <div className="flex flex-col gap-1">
              {carregandoAcesso && !contexto ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" /> 
                  Carregando sua assinatura…
                </div>
              ) : falhou || !contexto ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-sm text-destructive">
                    Não foi possível carregar sua assinatura.
                  </p>
                  <Button size="sm" variant="outline" className="h-8" onClick={() => void recarregar()}>
                    Tentar novamente
                  </Button>
                </div>
              ) : emTeste ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-success">
                    <div className="h-2 w-2 rounded-full bg-success animate-pulse" />
                    Período de teste ativo
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {diasTeste !== null && diasTeste !== undefined
                      ? diasTeste <= 0
                        ? "Último dia de teste. Escolha um plano para continuar sem interrupção."
                        : `Faltam ${diasTeste} ${diasTeste === 1 ? "dia" : "dias"} de teste. Escolha um plano para continuar sem interrupção.`
                      : "Escolha um plano para continuar sem interrupção."}
                  </p>
                </div>
              ) : status === "ativa" && planoEfetivo ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-success">
                    <div className="h-2 w-2 rounded-full bg-success" />
                    Assinatura ativa.
                  </div>
                  {(ultimoPagamento || proximaCobranca) && (
                    <p className="text-sm text-muted-foreground">
                      {pagamentoVencido ? (
                        <span className="text-destructive font-medium">
                          Pagamento em aberto. 
                          {diasCarencia !== null && diasCarencia > 0 
                            ? ` Regularize em até ${diasCarencia} ${diasCarencia === 1 ? 'dia' : 'dias'}.` 
                            : ' Regularize hoje.'}
                        </span>
                      ) : (
                        proximaCobranca && `Próxima cobrança em ${proximaCobranca}.`
                      )}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                    <div className="h-2 w-2 rounded-full bg-muted-foreground/30" />
                    {status === "vencida"
                      ? "Assinatura vencida."
                      : status === "suspensa"
                        ? "Assinatura suspensa."
                        : status === "cancelada"
                          ? "Assinatura cancelada."
                          : "Sem plano ativo."}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Seus dados continuam guardados com segurança.
                  </p>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {!ehDono && (
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground">
            Somente o proprietário da empresa pode contratar ou alterar o plano da organização.
          </p>
        </div>
      )}

      {ehDono && <DadosCobranca onStatus={setCobrancaOk} />}

        <Card className="border-border/50 bg-card/50 shadow-lg shadow-black/10">
          <CardHeader className="pb-4 border-b border-border/10">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <CreditCard className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base font-bold">Forma de pagamento</CardTitle>
                <p className="text-xs text-muted-foreground">Escolha como deseja ser cobrado</p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setForma("cartao")}
                aria-pressed={forma === "cartao"}
                className={`group flex items-start gap-4 rounded-xl border p-4 text-left transition-all ${
                  forma === "cartao" 
                    ? "border-primary bg-primary/5 shadow-md shadow-primary/5 ring-1 ring-primary/20" 
                    : "border-border/50 bg-background/30 hover:border-primary/30 hover:bg-background/50"
                }`}
              >
                <div className={`mt-0.5 rounded-lg p-2 transition-colors ${
                  forma === "cartao" ? "bg-primary text-white" : "bg-muted text-muted-foreground group-hover:bg-primary/20 group-hover:text-primary"
                }`}>
                  <CreditCard className="h-4 w-4" />
                </div>
                <span>
                  <span className={`block text-sm font-bold transition-colors ${
                    forma === "cartao" ? "text-primary" : "text-foreground"
                  }`}>
                    Cartão de crédito
                  </span>
                  <span className="block text-xs text-muted-foreground mt-0.5">
                    Cobrança mensal automática
                  </span>
                </span>
              </button>
              
              <button
                type="button"
                onClick={() => setForma("pix")}
                aria-pressed={forma === "pix"}
                className={`group flex items-start gap-4 rounded-xl border p-4 text-left transition-all ${
                  forma === "pix" 
                    ? "border-primary bg-primary/5 shadow-md shadow-primary/5 ring-1 ring-primary/20" 
                    : "border-border/50 bg-background/30 hover:border-primary/30 hover:bg-background/50"
                }`}
              >
                <div className={`mt-0.5 rounded-lg p-2 transition-colors ${
                  forma === "pix" ? "bg-primary text-white" : "bg-muted text-muted-foreground group-hover:bg-primary/20 group-hover:text-primary"
                }`}>
                  <QrCode className="h-4 w-4" />
                </div>
                <span>
                  <span className={`block text-sm font-bold transition-colors ${
                    forma === "pix" ? "text-primary" : "text-foreground"
                  }`}>
                    Pix
                  </span>
                  <span className="block text-xs text-muted-foreground mt-0.5">
                    Renovação manual todo mês
                  </span>
                </span>
              </button>
            </div>

            {forma === "pix" && (
              <div className="flex items-start gap-3 rounded-xl border border-warning/20 bg-warning/5 p-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-foreground">Atenção ao renovar com Pix</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    O Pix não é débito automático. Todo mês o Asaas gera uma nova cobrança que precisa ser paga manualmente para manter o acesso.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>



      <div className="grid items-stretch gap-4 md:grid-cols-3">
        {PLANOS_VENDA.map((p) => {
          const atual = status === "ativa" && planoEfetivo === p.id;
          return (
            <Card
              key={p.id}
              className={`flex h-full flex-col ${p.destaque ? "border-primary shadow-sm" : ""}`}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">{p.nome}</CardTitle>
                  {p.selo && <Badge variant="secondary">{p.selo}</Badge>}
                  {atual && <Badge>Plano atual</Badge>}
                </div>
                <p className="text-2xl font-bold text-foreground">
                  {brl(p.preco)}
                  <span className="text-sm font-medium text-muted-foreground">/mês</span>
                </p>
                <p className="text-sm text-muted-foreground">{p.resumo}</p>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <ul className="space-y-1.5">
                  {p.itens.map((item) => (
                    <li key={item} className="flex gap-2 text-sm text-muted-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{item}</span>
                    </li>
                  ))}
                  <li className="flex gap-2 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>
                      Até {p.usuarios} {p.usuarios === 1 ? "usuário" : "usuários"} com acesso
                    </span>
                  </li>
                </ul>
                <Button
                  className="mt-auto w-full"
                  variant={p.destaque ? "default" : "outline"}
                  disabled={!ehDono || carregando !== null}
                  onClick={() => void assinar(p.id)}
                >
                  {carregando === p.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : forma === "pix" ? (
                    <QrCode className="h-4 w-4" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  {atual
                    ? "Renovar assinatura"
                    : forma === "pix"
                      ? "Assinar com Pix"
                      : "Assinar"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <p className="flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
        <Sparkles className="h-3.5 w-3.5" />
        {forma === "pix"
          ? "O pagamento é feito na página segura do Asaas, por QR Code. A cada mês uma nova cobrança Pix é gerada para você pagar."
          : "Pagamento no cartão de crédito, com cobrança mensal automática. Os dados do cartão são digitados na página segura do Asaas — o Gestor Pro nunca recebe esses dados."}
      </p>
    </div>
  );
}
