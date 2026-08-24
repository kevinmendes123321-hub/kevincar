import { useMemo, useEffect, useState, useRef } from "react";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin, Save, Settings, Crown, ChevronRight, Monitor, Sun, Moon, Clock, Calendar as CalendarIcon, TrendingUp, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { salvarMetaFaturamento } from "@/lib/financeiro.functions";
import { useAcesso } from "@/hooks/use-acesso";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TemaSeletor } from "@/components/tema-toggle";
import { ExpedienteCard } from "@/components/expediente-card";
import { AgendaConfigCard } from "@/components/agenda-config-card";
import { MensagensConfigCard } from "@/components/mensagens-config-card";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getConfigAdmin, salvarConfig } from "@/lib/emergencia.functions";
import { useOrganizacao } from "@/lib/servicos-catalogo";
import { supabase } from "@/integrations/supabase/client";
import { mascararTelefone, normalizarTelefoneEntrada } from "@/lib/telefone";
import { mascaraMoeda, moedaParaCampo, parseMoeda } from "@/lib/utils";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


export const Route = createFileRoute("/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações | Gestor Pro" },
      {
        name: "description",
        content: "Defina a taxa de deslocamento por horário, km incluído e dados do Pix.",
      },
      { property: "og:title", content: "Configurações | Gestor Pro" },
      { property: "og:description", content: "Preços do atendimento emergencial da oficina." },
    ],
  }),
  component: ConfiguracoesPage,
});

type Config = {
  id: string;
  taxa_ate_18: number;
  taxa_18_22: number;
  taxa_22_00: number;
  taxa_00_03: number;
  km_incluido: number;
  valor_km_adicional: number;
  oficina_lat: number | null;
  oficina_lng: number | null;
  pix_chave: string | null;
  pix_nome: string | null;
  whatsapp_oficina: string | null;
};

function ConfiguracoesPage() {
  const buscar = useServerFn(getConfigAdmin);
  const salvar = useServerFn(salvarConfig);
  const [form, setForm] = useState<Config | null>(null);
  const [salvando, setSalvando] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["emergencia-config"],
    queryFn: () => buscar(),
  });

  useEffect(() => {
    if (data) setForm(data as unknown as Config);
  }, [data]);

  const num = useMemo(() => (k: keyof Config) => ({
    type: "number",
    step: "0.01",
    value: String(form?.[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => f ? { ...f, [k]: e.target.value === "" ? 0 : Number(e.target.value) } : null),
  }), [form]);

  const dinheiro = useMemo(() => (k: keyof Config) => ({
    inputMode: "decimal" as const,
    placeholder: "0,00",
    value: moedaParaCampo(Number(form?.[k] ?? 0)),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => f ? { ...f, [k]: parseMoeda(mascaraMoeda(e.target.value)) } : null),
  }), [form]);

  const txt = useMemo(() => (k: keyof Config) => ({
    value: String(form?.[k] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => f ? { ...f, [k]: e.target.value } : null),
  }), [form]);

  if (isLoading || !form) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }


  async function enviar() {
    if (!form) return;
    setSalvando(true);
    try {
      await salvar({
        data: {
          id: form.id,
          taxa_ate_18: Number(form.taxa_ate_18),
          taxa_18_22: Number(form.taxa_18_22),
          taxa_22_00: Number(form.taxa_22_00),
          taxa_00_03: Number(form.taxa_00_03),
          km_incluido: Number(form.km_incluido),
          valor_km_adicional: Number(form.valor_km_adicional),
          oficina_lat: form.oficina_lat != null ? Number(form.oficina_lat) : null,
          oficina_lng: form.oficina_lng != null ? Number(form.oficina_lng) : null,
          pix_chave: form.pix_chave || null,
          pix_nome: form.pix_nome || null,
          whatsapp_oficina: normalizarTelefoneEntrada(form.whatsapp_oficina) || null,
        },
      });
      toast.success("Configurações salvas.");
    } catch {
      toast.error("Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  }

  function usarLocalizacaoAtual() {
    navigator.geolocation?.getCurrentPosition(
      (pos) =>
        setForm((f) =>
          f ? { ...f, oficina_lat: pos.coords.latitude, oficina_lng: pos.coords.longitude } : f,
        ),
      () => toast.error("Não foi possível pegar a localização."),
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/30 dark:border-emerald-900/50 dark:text-emerald-500">
          <Settings className="h-6 w-6" />
        </div>
        <PageHeader
          title="Configurações"
          subtitle="Taxa de deslocamento do atendimento emergencial"
        />
      </div>

      <Tabs defaultValue="geral" className="space-y-6">
        <TabsList className="bg-slate-100 dark:bg-emerald-950/20 p-1 rounded-xl w-full sm:w-auto overflow-x-auto justify-start inline-flex whitespace-nowrap">
          <TabsTrigger value="geral" className="rounded-lg px-6 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-emerald-900/40 font-bold text-xs uppercase tracking-wider transition-all">
            Geral
          </TabsTrigger>
          <TabsTrigger value="mensagens" className="rounded-lg px-6 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-emerald-900/40 font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2">
            <MessageCircle className="h-3.5 w-3.5" />
            Mensagens
          </TabsTrigger>
          <TabsTrigger value="emergencia" className="rounded-lg px-6 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-emerald-900/40 font-bold text-xs uppercase tracking-wider transition-all">
            Emergência
          </TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-6 mt-0">
          <Card className="overflow-hidden border-border bg-card shadow-sm rounded-2xl dark:border-emerald-900/20 dark:bg-card/50">
            <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 shrink-0 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-500">
                  <Crown className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-bold text-foreground">Plano e assinatura</p>
                  <p className="text-sm text-muted-foreground">
                    Veja a situação da sua assinatura, compare os planos e faça upgrade.
                  </p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm" className="border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 dark:text-emerald-400 group">
                <Link to="/plano" className="flex items-center gap-2">
                  Ver meu plano
                  <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm rounded-2xl overflow-hidden dark:border-emerald-900/20 dark:bg-card/50">
            <CardHeader className="border-b border-border pb-4 dark:border-emerald-900/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-500">
                  <Monitor className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Aparência</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <p className="text-sm text-slate-800 dark:text-muted-foreground leading-relaxed">
                Escolha o tema da interface. "Sistema" segue a configuração do seu aparelho.
              </p>
              <TemaSeletor />
            </CardContent>
          </Card>

          <ExpedienteCard />
          <AgendaConfigCard />
          <MetaMensalCard />
        </TabsContent>

        <TabsContent value="mensagens" className="mt-0">
          <MensagensConfigCard />
        </TabsContent>

        <TabsContent value="emergencia" className="space-y-6 mt-0">
          <Card className="border-border bg-card shadow-sm rounded-2xl overflow-hidden dark:border-emerald-900/20 dark:bg-card/50">
            <CardHeader className="border-b border-border pb-4 dark:border-emerald-900/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-500">
                  <Clock className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Taxa por faixa de horário (R$)</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
              {[
                { label: "Até 18:00", key: "taxa_ate_18" },
                { label: "18:00 às 22:00", key: "taxa_18_22" },
                { label: "22:00 às 00:00", key: "taxa_22_00" },
                { label: "00:00 às 03:00", key: "taxa_00_03" },
              ].map((item) => (
                <div key={item.key} className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">{item.label}</Label>
                  <Input 
                    {...dinheiro(item.key as keyof Config)} 
                    className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500"
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm rounded-2xl overflow-hidden dark:border-emerald-900/20 dark:bg-card/50">
            <CardHeader className="border-b border-border pb-4 dark:border-emerald-900/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-500">
                  <MapPin className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Distância e Localização</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">Distância incluída (km)</Label>
                  <Input {...num("km_incluido")} className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">Valor por km adicional (R$)</Label>
                  <Input {...dinheiro("valor_km_adicional")} className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">Latitude da oficina</Label>
                  <Input {...num("oficina_lat")} className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">Longitude da oficina</Label>
                  <Input {...num("oficina_lng")} className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500" />
                </div>
              </div>
              <Button 
                type="button" 
                variant="outline" 
                onClick={usarLocalizacaoAtual}
                className="w-full sm:w-auto border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
              >
                <MapPin className="mr-2 h-4 w-4" /> Usar minha localização como oficina
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border bg-card shadow-sm rounded-2xl overflow-hidden dark:border-emerald-900/20 dark:bg-card/50">
            <CardHeader className="border-b border-border pb-4 dark:border-emerald-900/10">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-500">
                  <Save className="h-5 w-5" />
                </div>
                <CardTitle className="text-base font-bold">Pagamento (Pix)</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">Chave Pix</Label>
                <Input {...txt("pix_chave")} className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">Nome do recebedor</Label>
                <Input {...txt("pix_nome")} className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">WhatsApp da oficina</Label>
                <Input
                  {...txt("whatsapp_oficina")}
                  value={mascararTelefone(form.whatsapp_oficina)}
                  inputMode="tel"
                  maxLength={16}
                  onChange={(e) =>
                    setForm({ ...form, whatsapp_oficina: normalizarTelefoneEntrada(e.target.value) })
                  }
                  placeholder="(00) 00000-0000"
                  className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500" />
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end pt-4">
            <Button 
              onClick={enviar} 
              disabled={salvando}
              className="bg-primary hover:bg-primary-dark text-primary-foreground rounded-lg px-8 h-12 shadow-lg shadow-primary/20 dark:shadow-emerald-900/20"
            >
              {salvando ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Save className="mr-2 h-5 w-5" />}
              <span className="font-bold">Salvar configurações de emergência</span>
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function MetaMensalCard() {
  const location = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (location.hash === "#meta-mensal" && inputRef.current) {
      inputRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      inputRef.current.focus();
      
      const input = inputRef.current;
      input.classList.add("ring-2", "ring-primary", "ring-offset-2");
      const timer = setTimeout(() => {
        input.classList.remove("ring-2", "ring-primary", "ring-offset-2");
      }, 2000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [location.hash]);

  const qc = useQueryClient();
  const { temRecurso } = useAcesso();
  const { data: org } = useOrganizacao();
  const salvarMetaFn = useServerFn(salvarMetaFaturamento);
  const [meta, setMeta] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const valor = meta ?? (org?.meta_faturamento_mensal != null ? moedaParaCampo(org.meta_faturamento_mensal) : "");

  async function salvarMeta() {
    if (!org?.id) return;
    setSalvando(true);
    try {
      await salvarMetaFn({ data: { meta: valor === "" ? null : parseMoeda(valor) } });
      toast.success("Meta mensal salva.");
      qc.invalidateQueries({ queryKey: ["organizacao-atual"] });
    } catch {
      toast.error("Não foi possível salvar a meta.");
    } finally {
      setSalvando(false);
    }
  }

  if (!temRecurso("financeiro_avancado")) return null;

  return (
    <Card className="border-border bg-card shadow-sm rounded-2xl overflow-hidden dark:border-emerald-900/20 dark:bg-card/50">
      <CardHeader className="border-b border-border pb-4 dark:border-emerald-900/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-500">
            <TrendingUp className="h-5 w-5" />
          </div>
          <CardTitle className="text-base font-bold">Meta de faturamento mensal</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-slate-900 dark:text-muted-foreground uppercase tracking-wider">Meta do mês (R$)</Label>
          <Input
            ref={inputRef}
            inputMode="decimal"
            placeholder="Deixe vazio para não usar meta"
            value={valor}
            onChange={(e) => setMeta(mascaraMoeda(e.target.value))}
            className="border-slate-200 bg-white text-slate-900 focus-visible:ring-emerald-500 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:text-foreground dark:focus-visible:ring-emerald-500"
          />
        </div>
        <div className="flex items-end">
          <Button 
            type="button" 
            onClick={salvarMeta} 
            disabled={salvando}
            className="w-full sm:w-auto border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-400 dark:hover:bg-emerald-900/50"
          >
            {salvando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Salvar meta
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
