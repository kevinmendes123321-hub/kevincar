import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";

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
import { brl } from "@/lib/utils";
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
        valor_padrao: Number(String(form.valor_padrao).replace(",", ".")) || 0,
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
            onClick={() => {
              setForm(vazio);
              setEditandoId(null);
              setAberto(true);
            }}
          >
            <Plus className="h-4 w-4" /> Novo serviço
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tipo de oficina</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px] space-y-1.5">
            <Label>Segmento</Label>
            <Select value={tipo} onValueChange={(v) => salvarTipo.mutate(v as TipoNegocio)}>
              <SelectTrigger>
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
            <Button
              variant="secondary"
              onClick={() => importarSugestoes.mutate()}
              disabled={importarSugestoes.isPending}
            >
              <Sparkles className="h-4 w-4" /> Adicionar {sugestoes.length} serviços sugeridos
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : servicos.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nenhum serviço cadastrado ainda.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Serviço</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead className="text-right">Valor padrão</TableHead>
                    <TableHead className="text-right">Duração</TableHead>
                    <TableHead>Ativo</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {servicos.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.nome}</TableCell>
                      <TableCell className="text-muted-foreground">{s.categoria ?? "—"}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {s.valor_padrao ? brl(Number(s.valor_padrao)) : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {s.tempo_estimado_min ? `${s.tempo_estimado_min} min` : "—"}
                      </TableCell>
                      <TableCell>
                        <Switch checked={s.ativo} onCheckedChange={() => alternar.mutate(s)} />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Editar serviço"
                          onClick={() => {
                            setForm({
                              nome: s.nome,
                              categoria: s.categoria ?? "",
                              valor_padrao: s.valor_padrao ? String(s.valor_padrao) : "",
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
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Excluir serviço"
                          onClick={() => remover.mutate(s.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editandoId ? "Editar serviço" : "Novo serviço"}</DialogTitle>
            <DialogDescription>
              O valor padrão é apenas uma sugestão e pode ser alterado em cada ordem de serviço.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                value={form.nome}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="categoria">Categoria</Label>
              <Input
                id="categoria"
                placeholder="Elétrica, Motor, Estética..."
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="duracao">Duração estimada (min)</Label>
              <Input
                id="duracao"
                type="number"
                min={5}
                step={5}
                placeholder="30, 45, 60, 90, 120..."
                value={form.tempo_estimado_min}
                onChange={(e) => setForm({ ...form, tempo_estimado_min: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">
                Usada na Agenda para calcular o horário final. Opcional.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="valor">Valor padrão (R$)</Label>
              <Input
                id="valor"
                inputMode="decimal"
                placeholder="0,00"
                value={form.valor_padrao}
                onChange={(e) => setForm({ ...form, valor_padrao: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="descricao">Descrição (opcional)</Label>
              <Input
                id="descricao"
                value={form.descricao}
                onChange={(e) => setForm({ ...form, descricao: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="ativo"
                checked={form.ativo}
                onCheckedChange={(v) => setForm({ ...form, ativo: v })}
              />
              <Label htmlFor="ativo">Ativo</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={() => salvar.mutate()} disabled={salvar.isPending}>
              {salvar.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
