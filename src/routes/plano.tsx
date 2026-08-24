import { useState, useRef } from "react";
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, BarChart3, Briefcase, Check, CreditCard, Crown, Loader2, QrCode, ShieldCheck, Sparkles, X, CheckCircle2, ArrowRight, ChevronRight, Lock } from "lucide-react";
import { toast } from "sonner";


import { DadosCobranca } from "@/components/dados-cobranca";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAcesso } from "@/hooks/use-acesso";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CartaoForm, type CartaoData } from "@/components/cartao-form";
import { PixCheckout } from "@/components/pix-checkout";

import { PLANOS_VENDA } from "@/lib/vendas";
import { PLANO_LABEL, type Plano } from "@/lib/planos";
import { brl, cn, moedaParaCampo } from "@/lib/utils";
import { prepararPagamentoPix, confirmarPagamentoCartao } from "@/lib/assinatura-asaas.functions";
import { useServerFn } from "@tanstack/react-start";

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
  const [planoEmCheckout, setPlanoEmCheckout] = useState<Plano | null>(null);
  const [cobrancaOk, setCobrancaOk] = useState(false);
  const [etapaCheckout, setEtapaCheckout] = useState<"metodo" | "pix" | "cartao">("metodo");

  const [checkoutAtivo, setCheckoutAtivo] = useState(false);
  const [pixData, setPixData] = useState<any>(null);
  const [cartaoAprovado, setCartaoAprovado] = useState<boolean | null>(null);

  const [processandoPagamento, setProcessandoPagamento] = useState(false);
  const cartaoFormRef = useRef<{ submit: () => void }>(null);

  const fetchPix = useServerFn(prepararPagamentoPix);
  const fetchCartao = useServerFn(confirmarPagamentoCartao);

  const assinatura = (contexto as any)?.assinatura ?? null;
  const status: string | null = assinatura?.status ?? null;
  const ehDono = papel === "owner" || isSuperAdmin;
  const pagamentoVencido = Boolean((contexto as any)?.pagamento_vencido);
  const diasCarencia: number | null = (contexto as any)?.dias_carencia ?? null;
  const dataBr = (v: string | null | undefined) =>
    v ? new Date(`${String(v).slice(0, 10)}T00:00:00`).toLocaleDateString("pt-BR") : null;
  const ultimoPagamento = dataBr(assinatura?.ultimo_pagamento_em);
  const proximaCobranca = dataBr(assinatura?.proxima_cobranca);


  async function iniciarCheckout(plano: Plano) {
    setPlanoEmCheckout(plano);
    setEtapaCheckout("metodo");
    setCheckoutAtivo(true);
    setCartaoAprovado(null);
    setPixData(null);
  }

  async function escolherMetodo(metodo: "cartao" | "pix") {
    if (!planoEmCheckout) return;
    
    if (metodo === "pix") {
      setCarregando(planoEmCheckout);
      try {
        const res = await fetchPix({ data: { plano: planoEmCheckout, forma: "pix" } });
        setPixData(res);
        setEtapaCheckout("pix");
      } catch (err: any) {
        toast.error(err.message || "Erro ao gerar PIX");
      } finally {
        setCarregando(null);
      }
    } else {
      // Para cartão, usamos o checkout transparente ou o checkout do Asaas
      setCarregando(planoEmCheckout);
      try {
        const { criarCheckoutAssinatura } = await import("@/lib/assinatura-asaas.functions");
        // Nota: O handler de criarCheckoutAssinatura no servidor (confirmado em auditoria anterior) 
        // já busca a organização e garante o cliente Asaas.
        const res = await (useServerFn(criarCheckoutAssinatura) as any)({ 
          data: { plano: planoEmCheckout, forma: "cartao" } 
        });
        
        if (res.url) {
          window.location.href = res.url;
        } else {
          toast.error("Não foi possível gerar o link de pagamento.");
        }
      } catch (err: any) {
        toast.error(err.message || "Erro ao iniciar pagamento com cartão");
      } finally {
        setCarregando(null);
      }
    }
  }


  async function handleCartaoSubmit(data: CartaoData, plano: Plano) {
    setProcessandoPagamento(true);
    try {
      const res = await fetchCartao({ data: { plano, cartao: data } });
      if (res.aprovado) {
        setCartaoAprovado(true);
        toast.success("Assinatura realizada com sucesso!");
        setTimeout(() => {
          setCheckoutAtivo(false);
          recarregar();
        }, 3000);
      } else {
        setCartaoAprovado(false);
        toast.error("O pagamento foi recusado pela operadora.");
      }
    } catch (err: any) {
      toast.error(err.message || "Erro ao processar cartão");
      setCartaoAprovado(false);
    } finally {
      setProcessandoPagamento(false);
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

      <div className="grid items-stretch gap-6 md:grid-cols-3">
        {PLANOS_VENDA.map((p) => {
          const atual = status === "ativa" && planoEfetivo === p.id;
          const Icon = p.id === "basico" ? BarChart3 : p.id === "profissional" ? Briefcase : Crown;

          return (
            <Card
              key={p.id}
              className={`relative flex h-full flex-col overflow-hidden border-border/50 bg-card/40 transition-all hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 ${
                p.destaque ? "ring-2 ring-primary shadow-lg shadow-primary/10" : ""
              }`}
            >
              {p.destaque && (
                <div className="absolute right-0 top-0 bg-primary px-3 py-1 text-[10px] font-bold text-primary-foreground uppercase tracking-wider rounded-bl-lg">
                  MAIS ESCOLHIDO
                </div>
              )}

              <CardHeader className="pb-6">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 shadow-inner">
                  <Icon className="h-6 w-6 text-success" />
                </div>
                <div className="space-y-1">
                  <CardTitle className="text-xl font-bold">{p.nome}</CardTitle>
                  <p className="text-xs text-muted-foreground">{p.resumo}</p>
                </div>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-sm font-medium text-muted-foreground">R$</span>
                  <span className="text-4xl font-black text-foreground">
                    {moedaParaCampo(p.preco)}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">/mês</span>
                </div>

                <div className="mt-2 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                  Até {p.usuarios} {p.usuarios === 1 ? "usuário" : "usuários"} com login · OS ILIMITADAS
                </div>

                {atual && (
                  <Badge className="mt-4 w-fit border-success/30 bg-success/20 text-success hover:bg-success/30">
                    Plano atual
                  </Badge>
                )}
              </CardHeader>

              <CardContent className="flex flex-1 flex-col gap-8">
                <ul className="space-y-3">
                  {p.itens.map((item) => {
                    const isLegacy = item.startsWith("Tudo do ");
                    return (
                      <li key={item} className="flex items-start gap-3 text-sm">
                        <div className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-success/20">
                          <Check className="h-2.5 w-2.5 text-success" />
                        </div>
                        <span
                          className={cn(
                            "leading-tight",
                            isLegacy ? "font-bold text-success" : "text-muted-foreground"
                          )}
                        >
                          {isLegacy ? `${item} +` : item}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <Button
                  className={`mt-auto h-11 w-full rounded-xl font-bold shadow-lg transition-all ${
                    p.destaque
                      ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/20"
                      : "border-border/50 bg-background/50 hover:bg-background shadow-black/10"
                  }`}
                  variant={p.destaque ? "default" : "outline"}
                  disabled={!ehDono || carregando !== null}
                  onClick={() => void iniciarCheckout(p.id)}
                >
                  {carregando === p.id ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ArrowRight className="mr-2 h-4 w-4" />
                  )}
                  {atual ? "Renovar assinatura" : "Assinar agora"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-4 py-8 border-t border-border/10">
        <div className="flex items-center gap-6 opacity-40 grayscale transition-all hover:opacity-100 hover:grayscale-0">
          <div className="h-8 w-24 bg-foreground/20 rounded animate-pulse" />
          <div className="h-8 w-24 bg-foreground/20 rounded animate-pulse" />
        </div>
        
        <p className="flex items-start justify-center gap-2 max-w-2xl text-center text-xs text-muted-foreground leading-relaxed">
          <Sparkles className="h-4 w-4 shrink-0 text-primary mt-0.5" />
          <span>
            Pagamento processado pela página segura do Asaas. Os dados são protegidos por criptografia ponta a ponta durante todo o processo de assinatura.
          </span>
        </p>
      </div>

      <Dialog open={checkoutAtivo} onOpenChange={(o) => !processandoPagamento && setCheckoutAtivo(o)}>
        <DialogContent className={cn(
          "p-0 overflow-hidden border-none bg-white dark:bg-[#020D08] rounded-[22px] shadow-2xl w-[95vw] max-w-[95vw] sm:w-full",
          etapaCheckout === "pix" ? "sm:max-w-[480px]" : "sm:max-w-[560px]"
        )}>
          <div className="max-h-[90vh] overflow-y-auto custom-scrollbar w-full">
            {etapaCheckout === "metodo" ? (
              <div className="p-0">
                <DialogHeader className="mb-0 p-6 sm:p-10 pb-2">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <ShieldCheck className="h-7 w-7" />
                    </div>
                    <div className="flex-1 pt-0.5">
                      <DialogTitle className="text-2xl font-black text-foreground">
                        Assinar plano {PLANOS_VENDA.find(p => p.id === planoEmCheckout)?.nome}
                      </DialogTitle>
                      <p className="text-sm text-muted-foreground font-medium mt-1">
                        Escolha como deseja realizar o pagamento.
                      </p>
                    </div>
                  </div>
                </DialogHeader>

                <div className="grid gap-4 px-6 sm:px-10 pb-4">
                  <button
                    onClick={() => escolherMetodo("pix")}
                    disabled={carregando !== null}
                    className="group relative flex items-center justify-between gap-4 rounded-2xl border border-primary/10 bg-card p-6 text-left transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-xl hover:shadow-primary/5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                        {carregando ? <Loader2 className="h-6 w-6 animate-spin" /> : <QrCode className="h-6 w-6" />}
                      </div>
                      <div>
                        <span className="block text-lg font-bold text-foreground">Pix</span>
                        <span className="block text-xs text-muted-foreground font-medium">Renovação manual todo mês</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </button>

                  <button
                    onClick={() => escolherMetodo("cartao")}
                    className="group relative flex items-center justify-between gap-4 rounded-2xl border border-primary/10 bg-card p-6 text-left transition-all hover:border-primary/40 hover:bg-primary/5 hover:shadow-xl hover:shadow-primary/5"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                        <CreditCard className="h-6 w-6" />
                      </div>
                      <div>
                        <span className="block text-lg font-bold text-foreground">Cartão de crédito</span>
                        <span className="block text-xs text-muted-foreground font-medium">Cobrança mensal automática</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </button>
                </div>

                <div className="mx-6 sm:mx-10 mb-8 flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-primary/5 text-[10px] font-bold text-primary uppercase tracking-wider text-center">
                  <Lock className="h-2.5 w-2.5 shrink-0" />
                  <span>
                    Pagamento 100% seguro
                    <span className="text-muted-foreground normal-case font-medium ml-1">· Seus dados estão protegidos com criptografia.</span>
                  </span>
                </div>
              </div>
            ) : etapaCheckout === "pix" ? (
              <div className="p-0">
                <DialogHeader className="mb-0 p-6 sm:p-8 pb-2">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <QrCode className="h-7 w-7" />
                    </div>
                    <div className="flex-1 pt-0.5">
                      <DialogTitle className="text-xl font-black text-foreground">
                        Pagamento via Pix
                      </DialogTitle>
                      <p className="text-sm text-muted-foreground font-medium mt-1">
                        Finalize sua assinatura com Pix.
                      </p>
                    </div>
                  </div>
                </DialogHeader>

                <div className="px-6 sm:px-8 pb-8">
                  {pixData ? (
                    <PixCheckout
                      qrImagem={pixData.qrImagem}
                      qrPayload={pixData.qrPayload}
                      valor={pixData.valor}
                      vencimento={pixData.vencimento}
                      planoNome={PLANOS_VENDA.find(p => p.id === planoEmCheckout)?.nome || null}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 px-6 space-y-6">
                      <div className="relative">
                        <div className="absolute inset-0 bg-emerald-500/20 rounded-full blur-xl animate-pulse"></div>
                        <Loader2 className="relative h-12 w-12 text-emerald-500 animate-spin" />
                      </div>
                      <div className="text-center space-y-2">
                        <p className="text-base font-bold text-foreground">Gerando cobrança Pix...</p>
                        <p className="text-xs text-muted-foreground max-w-[200px] mx-auto">
                          Aguarde um momento enquanto preparamos seu acesso.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-0">
                <DialogHeader className="mb-0 p-6 sm:p-8 pb-2">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <CreditCard className="h-7 w-7" />
                    </div>
                    <div className="flex-1 pt-0.5">
                      <DialogTitle className="text-xl font-black text-foreground sm:text-2xl">
                        Pagamento com cartão
                      </DialogTitle>
                      <p className="text-sm text-muted-foreground font-medium mt-1">
                        Preencha os dados de cobrança e do cartão para concluir a assinatura.
                      </p>
                    </div>
                  </div>
                </DialogHeader>

                <div className="max-h-[70vh] overflow-y-auto custom-scrollbar px-6 sm:px-8 pb-8">

                  <div className="space-y-8">
                    {cartaoAprovado === null ? (
                      <div className="space-y-8">
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <div className="h-px flex-1 bg-border/50" />
                            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Dados de Cobrança</span>
                            <div className="h-px flex-1 bg-border/50" />
                          </div>
                          {ehDono && <DadosCobranca onStatus={setCobrancaOk} />}
                        </div>

                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <div className="h-px flex-1 bg-border/50" />
                            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">Dados do Cartão</span>
                            <div className="h-px flex-1 bg-border/50" />
                          </div>

                          <CartaoForm
                            ref={cartaoFormRef}
                            disabled={processandoPagamento}
                            onSubmit={(data) => {
                              if (!cobrancaOk) {
                                toast.error("Por favor, salve seus dados de cobrança primeiro.");
                                return;
                              }
                              planoEmCheckout && handleCartaoSubmit(data, planoEmCheckout);
                            }}
                          />
                        </div>

                        <div className="rounded-xl border border-primary/10 bg-primary/5 p-4 dark:bg-primary/10">
                          <div className="flex items-start gap-3">
                            <ShieldCheck className="h-5 w-5 shrink-0 text-primary mt-0.5" />
                            <div className="space-y-0.5">
                              <p className="text-sm font-bold text-foreground">Pagamento 100% seguro</p>
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                Seus dados estão protegidos durante o pagamento.
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="pt-2">
                          <Button
                            onClick={() => cartaoFormRef.current?.submit()}
                            disabled={processandoPagamento}
                            className="h-[52px] w-full rounded-xl bg-primary text-base font-bold text-white shadow-lg shadow-primary/20 transition-all hover:bg-primary-dark active:scale-[0.98] disabled:opacity-50"
                          >
                            {processandoPagamento ? (
                              <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Processando...
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="mr-2 h-5 w-5" />
                                Confirmar Pagamento
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    ) : cartaoAprovado ? (
                      <div className="flex flex-col items-center gap-4 py-8 animate-in zoom-in-95">
                        <div className="h-16 w-16 rounded-full bg-success/20 flex items-center justify-center">
                          <CheckCircle2 className="h-10 w-10 text-success" />
                        </div>
                        <div className="text-center">
                          <h3 className="text-lg font-bold">Pagamento Aprovado!</h3>
                          <p className="text-sm text-muted-foreground">Sua assinatura foi ativada com sucesso.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-4 py-8 animate-in zoom-in-95">
                        <div className="h-16 w-16 rounded-full bg-destructive/20 flex items-center justify-center">
                          <X className="h-10 w-10 text-destructive" />
                        </div>
                        <div className="text-center">
                          <h3 className="text-lg font-bold">Pagamento Recusado</h3>
                          <p className="text-sm text-muted-foreground">Verifique os dados do cartão ou tente outra forma.</p>
                        </div>
                        <Button 
                          variant="outline" 
                          className="mt-2 rounded-xl"
                          onClick={() => setCartaoAprovado(null)}
                        >
                          Tentar Novamente
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
