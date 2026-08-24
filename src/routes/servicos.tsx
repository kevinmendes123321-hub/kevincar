import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { 
  Loader2, 
  Pencil, 
  Plus, 
  Sparkles, 
  Trash2, 
  Zap, 
  Snowflake, 
  Battery, 
  Gauge, 
  Fuel, 
  CircuitBoard, 
  Lightbulb, 
  Activity, 
  Wrench, 
  Cpu, 
  Box, 
  Truck, 
  Scan, 
  Settings2
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { brl, mascaraMoeda, moedaParaCampo, parseMoeda } from "@/lib/utils";
import {
  SUGESTOES,
  TIPOS_NEGOCIO,
  useOrganizacao,
  useServicosCatalogo,
  type ServicoCatalogo,
  type TipoNegocio,
} from "@/lib/servicos-catalogo";

export const Route = createFileRoute("/servicos")({
  head: () => ({
    meta: [
      { title: "Catálogo de serviços | Gestor Pro" },
      {
        name: "description",
        content:
          "Cadastre e edite os serviços oferecidos pela sua oficina, com valores padrão e categorias.",
      },
      { property: "og:title", content: "Catálogo de serviços | Gestor Pro" },
      {
        property: "og:description",
        content: "Serviços personalizados por oficina, usados nas ordens de serviço.",
      },
    ],
  }),
  component: ServicosCatalogoPage,
});

const vazio = {
  nome: "",
  categoria: "",
  valor_padrao: "",
  descricao: "",
  tempo_estimado_min: "",
  ativo: true,
};

function ServicosCatalogoPage() {
  const qc = useQueryClient();
  const { data: servicos = [], isLoading } = useServicosCatalogo(false);
  const { data: org } = useOrganizacao();
  const [aberto, setAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [form, setForm] = useState(vazio);

  const tipo = (org?.tipo_negocio ?? "outro") as TipoNegocio;
  const sugestoes = (SUGESTOES[tipo] ?? SUGESTOES.outro).filter(
    (s) => !servicos.some((x) => x.nome.toLowerCase() === s.nome.toLowerCase()),
  );

  const salvar = useMutation({
    mutationFn: async () => {
      const minutos = Number(String(form.tempo_estimado_min).replace(",", "."));
      const payload = {
        nome: form.nome.trim(),
        categoria: form.categoria.trim() || null,
        descricao: form.descricao.trim() || null,
        valor_padrao: parseMoeda(form.valor_padrao),
        tempo_estimado_min: Number.isFinite(minutos) && minutos > 0 ? Math.round(minutos) : null,
        ativo: form.ativo,
      };
      if (!payload.nome) throw new Error("Informe o nome do serviço");
      const { error } = editandoId
        ? await supabase.from("servicos_catalogo").update(payload).eq("id", editandoId)
        : await supabase.from("servicos_catalogo").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(editandoId ? "Serviço atualizado" : "Serviço cadastrado");
      setAberto(false);
      setEditandoId(null);
      setForm(vazio);
      qc.invalidateQueries({ queryKey: ["servicos-catalogo"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("servicos_catalogo").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Serviço excluído");
      qc.invalidateQueries({ queryKey: ["servicos-catalogo"] });
    },
    onError: () => toast.error("Não foi possível excluir (serviço pode estar em uso)."),
  });

  const alternar = useMutation({
    mutationFn: async (s: ServicoCatalogo) => {
      const { error } = await supabase
        .from("servicos_catalogo")
        .update({ ativo: !s.ativo })
        .eq("id", s.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["servicos-catalogo"] }),
  });

  const importarSugestoes = useMutation({
    mutationFn: async () => {
      if (!sugestoes.length) return;
      const { error } = await supabase
        .from("servicos_catalogo")
        .insert(sugestoes.map((s) => ({ nome: s.nome, categoria: s.categoria, valor_padrao: 0 })));
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Serviços sugeridos adicionados");
      qc.invalidateQueries({ queryKey: ["servicos-catalogo"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const salvarTipo = useMutation({
    mutationFn: async (valor: TipoNegocio) => {
      if (!org?.id) return;
      const { error } = await supabase
        .from("organizations")
        .update({ tipo_negocio: valor })
        .eq("id", org.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Tipo de oficina atualizado");
      qc.invalidateQueries({ queryKey: ["organizacao-atual"] });
    },
    onError: () => toast.error("Não foi possível atualizar o tipo de oficina."),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Catálogo de serviços"
        subtitle="Os serviços que aparecem nas ordens de serviço da sua oficina"
        actions={
          <Button
            className="bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={() => {
              setForm(vazio);
              setEditandoId(null);
              setAberto(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1.5" /> Novo serviço
          </Button>
        }
      />
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-muted/20 p-3 rounded-xl border border-border w-full sm:w-fit dark:bg-card/50 dark:border-primary/10">
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          <Settings2 className="h-4 w-4 text-primary shrink-0" />
          <Label className="text-[13px] font-semibold text-muted-foreground whitespace-nowrap overflow-hidden text-ellipsis">Segmento:</Label>
        </div>
        
        <div className="w-full sm:w-auto min-w-0 box-border">
          <Select value={tipo} onValueChange={(v) => salvarTipo.mutate(v as TipoNegocio)}>
            <SelectTrigger className="h-9 sm:h-8 w-full sm:min-w-[200px] bg-card border-border text-[13px] dark:border-primary/10 appearance-none">
              <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
              {TIPOS_NEGOCIO.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        {sugestoes.length > 0 && (
          <div className="w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              className="h-9 sm:h-8 w-full sm:w-auto text-[12px] bg-primary/5 hover:bg-primary/10 text-primary border-primary/20 dark:bg-primary/10 dark:hover:bg-primary/20 dark:border-none"
              onClick={() => importarSugestoes.mutate()}
              disabled={importarSugestoes.isPending}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Adicionar {sugestoes.length} sugestões
            </Button>
          </div>
        )}
      </div>

      <Card className="border-border bg-card shadow-sm dark:border-primary/5">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : servicos.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nenhum serviço cadastrado ainda.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="hover:bg-transparent border-border dark:border-primary/5">
                    <TableHead className="h-9 text-[11px] uppercase tracking-wider">Serviço</TableHead>
                    <TableHead className="h-9 text-[11px] uppercase tracking-wider">Categoria</TableHead>
                    <TableHead className="h-9 text-[11px] uppercase tracking-wider text-right">Valor padrão</TableHead>
                    <TableHead className="h-9 text-[11px] uppercase tracking-wider text-right">Duração</TableHead>
                    <TableHead className="h-9 text-[11px] uppercase tracking-wider">Ativo</TableHead>
                    <TableHead className="h-9 text-[11px] uppercase tracking-wider text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {servicos.map((s) => {
                    const nomeLower = s.nome.toLowerCase();
                    let Icon = Wrench;
                    if (nomeLower.includes("alternador")) Icon = Zap;
                    else if (nomeLower.includes("ar condicionado") || nomeLower.includes("climat")) Icon = Snowflake;
                    else if (nomeLower.includes("bateria")) Icon = Battery;
                    else if (nomeLower.includes("boia") || nomeLower.includes("medidor")) Icon = Gauge;
                    else if (nomeLower.includes("combust")) Icon = Fuel;
                    else if (nomeLower.includes("chicote") || nomeLower.includes("elétr")) Icon = CircuitBoard;
                    else if (nomeLower.includes("farol") || nomeLower.includes("ilumina")) Icon = Lightbulb;
                    else if (nomeLower.includes("injeção") || nomeLower.includes("pulso")) Icon = Activity;
                    else if (nomeLower.includes("mão de obra")) Icon = Wrench;
                    else if (nomeLower.includes("módulo") || nomeLower.includes("chip")) Icon = Cpu;
                    else if (nomeLower.includes("motor")) Icon = Settings2;
                    else if (nomeLower.includes("peça") || nomeLower.includes("caixa")) Icon = Box;
                    else if (nomeLower.includes("reboque") || nomeLower.includes("guincho")) Icon = Truck;
                    else if (nomeLower.includes("scanner") || nomeLower.includes("diagnóst")) Icon = Scan;

                    return (
                      <TableRow key={s.id} className="border-border hover:bg-primary/5 transition-colors group dark:border-primary/5">
                        <TableCell className="py-2.5 font-bold text-[13px] text-foreground">
                          <div className="flex items-center gap-2">
                            <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                            {s.nome}
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5">
                          {s.categoria ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-tight bg-primary/10 text-primary/80 border border-primary/20">
                              {s.categoria}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/30">—</span>
                          )}
                        </TableCell>
                        <TableCell className="py-2.5 text-right tabular-nums text-[13px] font-medium text-foreground">
                          {s.valor_padrao ? brl(Number(s.valor_padrao)) : <span className="text-muted-foreground/30">—</span>}
                        </TableCell>
                        <TableCell className="py-2.5 text-right tabular-nums text-[13px] text-muted-foreground">
                          {s.tempo_estimado_min ? `${s.tempo_estimado_min} min` : <span className="text-muted-foreground/30">—</span>}
                        </TableCell>
                        <TableCell className="py-2.5">
                          <Switch 
                            checked={s.ativo} 
                            onCheckedChange={() => alternar.mutate(s)}
                            className="scale-75 data-[state=checked]:bg-primary"
                          />
                        </TableCell>
                        <TableCell className="py-2.5 text-right">
                          <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 bg-muted/30 hover:bg-muted/50 text-muted-foreground"
                              aria-label="Editar serviço"
                              onClick={() => {
                                setForm({
                                  nome: s.nome,
                                  categoria: s.categoria ?? "",
                                  valor_padrao: s.valor_padrao ? moedaParaCampo(s.valor_padrao) : "",
                                  descricao: s.descricao ?? "",
                                  tempo_estimado_min: s.tempo_estimado_min
                                    ? String(s.tempo_estimado_min)
                                    : "",
                                  ativo: s.ativo,
                                });
                                setEditandoId(s.id);
                                setAberto(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-destructive/70 hover:text-destructive hover:bg-destructive/10"
                              aria-label="Excluir serviço"
                              onClick={() => remover.mutate(s.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[95vh] w-[95vw] max-w-[95vw] overflow-hidden flex flex-col p-0 sm:max-w-2xl rounded-[18px] border-primary/20 bg-card shadow-2xl">
          <DialogHeader className="p-6 pb-2">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Wrench className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <DialogTitle className="text-xl font-bold flex items-center gap-2 pr-4">
                  {editandoId ? "Editar serviço" : "Novo serviço"}
                </DialogTitle>
                <p className="text-xs font-medium text-success uppercase tracking-wider">
                  Catálogo de Serviços
                </p>
              </div>
            </div>
            <DialogDescription className="mt-4 flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed">
              <Sparkles className="h-4 w-4 shrink-0 text-primary" />
              <span>
                O valor padrão é apenas uma sugestão e poderá ser ajustado em cada ordem de serviço individualmente.
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6 scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
            <div className="grid gap-6">
              <div className="space-y-1.5">
                <Label htmlFor="serv-nome" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Nome do serviço</Label>
                <Input
                  id="serv-nome"
                  value={form.nome}
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex: Troca de óleo, Revisão Geral..."
                />
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="serv-categoria" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Categoria</Label>
                  <Input
                    id="serv-categoria"
                    placeholder="Elétrica, Motor, Estética..."
                    value={form.categoria}
                    className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                    onChange={(e) => setForm({ ...form, categoria: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="serv-valor" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Valor padrão (R$)</Label>
                  <Input
                    id="serv-valor"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={form.valor_padrao}
                    className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                    onChange={(e) => setForm({ ...form, valor_padrao: mascaraMoeda(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="serv-duracao" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Duração estimada (minutos)</Label>
                <Input
                  id="serv-duracao"
                  type="number"
                  min={5}
                  step={5}
                  placeholder="30, 60, 120..."
                  value={form.tempo_estimado_min}
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  onChange={(e) => setForm({ ...form, tempo_estimado_min: e.target.value })}
                />
                <p className="text-[10px] text-muted-foreground px-1 italic">
                  Utilizado pela Agenda para sugerir horários disponíveis.
                </p>
              </div>

              <div className="space-y-1.5 rounded-xl border border-border bg-muted/10 p-4 shadow-inner dark:bg-muted/20">
                <Label htmlFor="serv-descricao" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Descrição detalhada (opcional)</Label>
                <Input
                  id="serv-descricao"
                  value={form.descricao}
                  className="resize-none border-border bg-card rounded-xl text-base h-11"
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                  placeholder="Detalhes técnicos ou observações do serviço..."
                />
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-primary/10 bg-primary/5">
                <div className="space-y-0.5">
                  <Label htmlFor="serv-ativo" className="text-sm font-bold">Serviço ativo</Label>
                  <p className="text-[10px] text-muted-foreground">Inativo oculta o serviço em novas seleções.</p>
                </div>
                <Switch
                  id="serv-ativo"
                  checked={form.ativo}
                  onCheckedChange={(v) => setForm({ ...form, ativo: v })}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="sticky bottom-0 bg-card p-6 pt-2 border-t mt-auto flex items-center justify-between gap-3 sm:justify-end">
            <Button 
              variant="outline" 
              onClick={() => setAberto(false)}
              className="rounded-xl border-primary/20 hover:bg-primary/5 font-bold"
            >
              Cancelar
            </Button>
            <Button 
              onClick={() => salvar.mutate()} 
              disabled={salvar.isPending}
              className="rounded-xl bg-success text-success-foreground hover:bg-success/90 shadow-lg shadow-success/20 font-bold px-8"
            >
              {salvar.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {editandoId ? "Atualizar" : "Salvar serviço"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
