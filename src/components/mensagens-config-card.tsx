import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Save, RotateCcw, Variable, Smartphone, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useAcesso } from "@/hooks/use-acesso";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { obterModelos, salvarModelo, restaurarModeloPadrao } from "@/lib/mensagens-personalizadas.functions";
import { MENSAGENS, mensagemOS } from "@/lib/os-mensagens";
import { MENSAGENS_AGENDA, mensagemAgenda } from "@/lib/agenda-mensagens";
import { brl, cn } from "@/lib/utils";

const VARS = [
  { key: "{cliente}", label: "Nome do cliente" },
  { key: "{empresa}", label: "Nome da sua empresa" },
  { key: "{veiculo}", label: "Veículo/Item" },
  { key: "{placa}", label: "Placa do veículo" },
  { key: "{servico}", label: "Nome do serviço/título" },
  { key: "{data}", label: "Data" },
  { key: "{hora}", label: "Hora" },
  { key: "{valor}", label: "Valor total (R$)" },
  { key: "{endereco}", label: "Seu endereço" },
];

export function MensagensConfigCard() {
  const qc = useQueryClient();
  const { pode } = useAcesso();
  const fetchModelos = useServerFn(obterModelos);
  const saveModelo = useServerFn(salvarModelo);
  const resetModelo = useServerFn(restaurarModeloPadrao);

  const [tipoAtivo, setTipoAtivo] = useState("agendamento_confirmacao");
  const [templateLocal, setTemplateLocal] = useState("");
  const [salvando, setSalvando] = useState(false);

  const { data: modelos = [], isLoading } = useQuery({
    queryKey: ["whatsapp-templates"],
    queryFn: () => fetchModelos(),
  });

  const todosTipos = useMemo(() => [
    ...MENSAGENS_AGENDA.map(m => ({ tipo: `agendamento_${m.tipo}`, label: m.label })),
    ...MENSAGENS.map(m => ({ tipo: `os_${m.tipo}`, label: m.label })),
  ], []);

  const templateAtual = useMemo(() => {
    return modelos.find(m => m.tipo === tipoAtivo)?.template || "";
  }, [modelos, tipoAtivo]);

  // Sincroniza o editor quando muda o tipo ou carrega do banco
  useEffect(() => {
    setTemplateLocal(templateAtual);
  }, [templateAtual, tipoAtivo]);


  const preview = useMemo(() => {
    const d = {
      empresa: "Minha Oficina",
      cliente: "João Silva",
      numero: "123",
      item: "Civic G10",
      placa: "ABC-1234",
      total: 150.50,
      sinalValor: 150.50,
      servico: "Troca de Óleo",
      titulo: "Troca de Óleo",
      inicio: new Date().toISOString(),
      data: new Date().toLocaleDateString("pt-BR"),
      hora: "14:30",
      endereco: "Av. Principal, 100",
      link: "https://gestorpro.app/acompanhar/xyz"
    };

    if (tipoAtivo.startsWith("agendamento_")) {
      const t = tipoAtivo.replace("agendamento_", "") as any;
      return mensagemAgenda(t, d, templateLocal || null);
    } else {
      const t = tipoAtivo.replace("os_", "") as any;
      return mensagemOS(t, d, templateLocal || null);
    }
  }, [tipoAtivo, templateLocal]);

  async function salvar() {
    if (!templateLocal.trim()) {
      toast.error("O modelo não pode estar vazio.");
      return;
    }
    setSalvando(true);
    try {
      await saveModelo({ data: { tipo: tipoAtivo, template: templateLocal } });
      toast.success("Modelo salvo com sucesso!");
      qc.invalidateQueries({ queryKey: ["whatsapp-templates"] });
    } catch (err: any) {
      toast.error(err.message || "Erro ao salvar modelo");
    } finally {
      setSalvando(false);
    }
  }

  async function restaurar() {
    setSalvando(true);
    try {
      await resetModelo({ data: { tipo: tipoAtivo } });
      setTemplateLocal("");
      toast.success("Modelo restaurado para o padrão.");
      qc.invalidateQueries({ queryKey: ["whatsapp-templates"] });
    } catch (err: any) {
      toast.error(err.message || "Erro ao restaurar modelo");
    } finally {
      setSalvando(false);
    }
  }

  const inserirVariavel = (v: string) => {
    setTemplateLocal(prev => prev + v);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <Card className="border-border bg-card shadow-sm rounded-2xl overflow-hidden dark:border-emerald-900/20 dark:bg-card/50">
      <CardHeader className="border-b border-border pb-4 dark:border-emerald-900/10">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:border-emerald-900/50 dark:text-emerald-500">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-base font-bold">Modelos de WhatsApp</CardTitle>
            <CardDescription>Personalize as mensagens enviadas aos seus clientes</CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <Tabs value={tipoAtivo} onValueChange={setTipoAtivo} className="flex flex-col md:flex-row h-full min-h-[500px]">
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-border dark:border-emerald-900/10 bg-slate-50/50 dark:bg-emerald-950/10 p-2 overflow-y-auto max-h-[300px] md:max-h-none">
            <TabsList className="flex flex-col h-auto bg-transparent w-full gap-1 p-0">
              {todosTipos.map((t) => (
                <TabsTrigger
                  key={t.tipo}
                  value={t.tipo}
                  className={cn(
                    "justify-start px-3 py-2.5 h-auto text-xs font-medium w-full rounded-lg transition-all",
                    "data-[state=active]:bg-emerald-100 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-900/40 dark:data-[state=active]:text-emerald-400",
                    "hover:bg-slate-200/50 dark:hover:bg-emerald-900/20"
                  )}
                >
                  {t.label}
                  {modelos.some(m => m.tipo === t.tipo) && (
                    <div className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex-1 p-4 md:p-6 flex flex-col gap-6">
            <div className="grid lg:grid-cols-2 gap-6 flex-1">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-bold">Editor do Modelo</Label>
                  {templateAtual && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={restaurar}
                      className="h-7 text-[10px] font-bold text-muted-foreground hover:text-destructive gap-1 uppercase tracking-tighter"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restaurar padrão
                    </Button>
                  )}
                </div>
                
                <Textarea
                  value={templateLocal}
                  onChange={(e) => setTemplateLocal(e.target.value)}
                  placeholder="Utilize as variáveis abaixo para personalizar sua mensagem..."
                  className="min-h-[200px] font-mono text-sm leading-relaxed resize-none focus-visible:ring-emerald-500 bg-white dark:bg-emerald-950/10"
                />

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                    <Variable className="h-3 w-3" />
                    <span>Clique para inserir variáveis</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {VARS.map((v) => (
                      <button
                        key={v.key}
                        onClick={() => inserirVariavel(v.key)}
                        className="px-2 py-1 rounded bg-slate-100 dark:bg-emerald-900/20 text-[10px] font-medium text-slate-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors border border-slate-200 dark:border-emerald-900/30"
                        title={v.label}
                      >
                        {v.key}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-bold flex items-center gap-2">
                  <Smartphone className="h-4 w-4 text-emerald-500" />
                  Prévia da Mensagem
                </Label>
                
                <div className="relative rounded-2xl bg-[#E5DDD5] dark:bg-emerald-950/40 p-4 min-h-[250px] shadow-inner overflow-hidden border border-slate-300 dark:border-emerald-900/30">
                  <div className="absolute inset-0 opacity-[0.05] pointer-events-none bg-[url('https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png')] bg-repeat" />
                  
                  <div className="relative z-10 max-w-[90%] bg-white dark:bg-emerald-900/80 rounded-lg p-3 shadow-sm rounded-tl-none text-sm whitespace-pre-wrap leading-relaxed text-slate-800 dark:text-emerald-50">
                    {preview}
                    <div className="mt-1 flex justify-end">
                      <span className="text-[10px] text-slate-400 dark:text-emerald-500/60">{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-3 rounded-xl flex gap-2">
                  <Info className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-emerald-700 dark:text-emerald-400 leading-tight">
                    <strong>Dica:</strong> Mantenha o link de acompanhamento no final para que seu cliente possa ver fotos e status da OS em tempo real.
                  </p>
                </div>
              </div>
            </div>

            {pode("configuracoes.editar") && (
              <div className="flex justify-end pt-4 border-t border-border dark:border-emerald-900/10">
                <Button 
                  onClick={salvar} 
                  disabled={salvando || templateLocal === templateAtual}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 px-6 rounded-lg shadow-lg shadow-emerald-500/20"
                >
                  {salvando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Salvar Personalização
                </Button>
              </div>
            )}
          </div>
        </Tabs>
      </CardContent>
    </Card>
  );
}
