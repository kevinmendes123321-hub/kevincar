import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { RecursoGate } from "@/components/recurso-gate";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { supabase } from "@/integrations/supabase/client";
import { useAcesso } from "@/hooks/use-acesso";
import { cn } from "@/lib/utils";
import { useOrganizacao, useServicosCatalogo } from "@/lib/servicos-catalogo";
import { dentroDoExpediente, descreverDia, useExpediente } from "@/lib/expediente";
import { configSegmento, rotuloItem } from "@/lib/segmento-item";
import { AGENDA_STATUS, agendaStatusDef, type AgendaStatus } from "@/lib/agenda-status";
import {
  dataLongaBR,
  duracaoMin,
  hojeISO,
  horaLocal,
  montarInstante,
  somarDias,
  somarMinutos,
  useAgendamentosDoDia,
  type Agendamento,
} from "@/lib/agenda";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda | Gestor Pro" },
      {
        name: "description",
        content:
          "Agenda de horários: marque atendimentos por dia, vincule cliente, item e responsável.",
      },
      { property: "og:title", content: "Agenda | Gestor Pro" },
      {
        property: "og:description",
        content: "Marque atendimentos por dia com cliente, serviço e responsável.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RecursoGate feature="agenda">
      <AgendaPage />
    </RecursoGate>
  ),
});

type FormState = {
  id: string | null;
  dia: string;
  hora: string;
  duracao: string;
  clienteId: string;
  itemId: string;
  servicoId: string;
  responsavelId: string;
  titulo: string;
  status: AgendaStatus;
  observacao: string;
};

const SEM = "sem";

function formVazio(dia: string): FormState {
  return {
    id: null,
    dia,
    hora: "09:00",
    duracao: "60",
    clienteId: SEM,
    itemId: SEM,
    servicoId: SEM,
    responsavelId: SEM,
    titulo: "",
    status: "agendado",
    observacao: "",
  };
}

function AgendaPage() {
  const qc = useQueryClient();
  const { pode } = useAcesso();
  const podeEditar = pode("os.criar");
  const { data: org } = useOrganizacao();
  const segmento = configSegmento(org?.tipo_negocio);

  const [dia, setDia] = useState(hojeISO());
  const [aberto, setAberto] = useState(false);
  const [form, setForm] = useState<FormState>(() => formVazio(hojeISO()));

  const { data: agendamentos = [], isLoading } = useAgendamentosDoDia(dia);
  const { data: servicos = [] } = useServicosCatalogo();
  const { data: expediente = [] } = useExpediente();

  const { data: clientes = [] } = useQuery({
    queryKey: ["clientes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id, nome, telefone, ativo")
        .order("nome");
      if (error) throw error;
      return (data ?? []) as { id: string; nome: string; telefone: string | null; ativo: boolean }[];
    },
  });

  const { data: itens = [] } = useQuery({
    queryKey: ["veiculos-agenda"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("veiculos")
        .select("id, nome_item, placa, marca, modelo, cliente_id")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as {
        id: string;
        nome_item: string | null;
        placa: string | null;
        marca: string | null;
        modelo: string | null;
        cliente_id: string | null;
      }[];
    },
  });

  const { data: equipe = [] } = useQuery({
    queryKey: ["funcionarios"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("funcionarios")
        .select("id, nome, funcao, ativo")
        .order("nome");
      if (error) throw error;
      return (data ?? []) as { id: string; nome: string; funcao: string | null; ativo: boolean }[];
    },
  });

  const nomeCliente = useMemo(() => new Map(clientes.map((c) => [c.id, c.nome])), [clientes]);
  const nomeItem = useMemo(
    () => new Map(itens.map((i) => [i.id, rotuloItem(i)])),
    [itens],
  );
  const nomeServico = useMemo(() => new Map(servicos.map((s) => [s.id, s.nome])), [servicos]);
  const nomeResponsavel = useMemo(() => new Map(equipe.map((f) => [f.id, f.nome])), [equipe]);

  const itensDoCliente = useMemo(() => {
    if (form.clienteId === SEM) return itens;
    return itens.filter((i) => i.cliente_id === form.clienteId || i.id === form.itemId);
  }, [itens, form.clienteId, form.itemId]);

  const salvar = useMutation({
    mutationFn: async (dados: FormState) => {
      const minutos = Math.max(5, Number(dados.duracao) || 60);
      const diaSemana = new Date(`${dados.dia}T12:00:00`).getDay();
      const checagem = dentroDoExpediente(expediente, diaSemana, dados.hora, minutos);
      if (!checagem.ok) throw new Error(checagem.mensagem ?? "Fora do expediente");
      const registro = {
        cliente_id: dados.clienteId === SEM ? null : dados.clienteId,
        veiculo_id: dados.itemId === SEM ? null : dados.itemId,
        servico_id: dados.servicoId === SEM ? null : dados.servicoId,
        responsavel_id: dados.responsavelId === SEM ? null : dados.responsavelId,
        titulo: dados.titulo.trim() || null,
        inicio: montarInstante(dados.dia, dados.hora),
        fim: montarInstante(dados.dia, somarMinutos(dados.hora, minutos)),
        status: dados.status,
        observacao: dados.observacao.trim() || null,
      };
      if (dados.id) {
        const { error } = await supabase
          .from("agendamentos")
          .update(registro)
          .eq("id", dados.id);
        if (error) throw error;
      } else {
        // organization_id é preenchido pelo gatilho set_org_id no banco
        const { error } = await supabase
          .from("agendamentos")
          .insert(registro as unknown as never);
        if (error) throw error;
      }
    },
    onSuccess: (_d, dados) => {
      toast.success(dados.id ? "Agendamento atualizado" : "Agendamento criado");
      qc.invalidateQueries({ queryKey: ["agendamentos"] });
      setAberto(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const mudarStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AgendaStatus }) => {
      const { error } = await supabase.from("agendamentos").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["agendamentos"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("agendamentos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Agendamento excluído");
      qc.invalidateQueries({ queryKey: ["agendamentos"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function abrirNovo() {
    setForm(formVazio(dia));
    setAberto(true);
  }

  function abrirEdicao(a: Agendamento) {
    const inicio = new Date(a.inicio);
    setForm({
      id: a.id,
      dia,
      hora: `${String(inicio.getHours()).padStart(2, "0")}:${String(inicio.getMinutes()).padStart(2, "0")}`,
      duracao: String(duracaoMin(a.inicio, a.fim) || 60),
      clienteId: a.cliente_id ?? SEM,
      itemId: a.veiculo_id ?? SEM,
      servicoId: a.servico_id ?? SEM,
      responsavelId: a.responsavel_id ?? SEM,
      titulo: a.titulo ?? "",
      status: a.status,
      observacao: a.observacao ?? "",
    });
    setAberto(true);
  }

  function escolherServico(id: string) {
    const servico = servicos.find((s) => s.id === id);
    const estimado = (servico as { tempo_estimado_min?: number | null } | undefined)
      ?.tempo_estimado_min;
    setForm((f) => ({
      ...f,
      servicoId: id,
      duracao: estimado ? String(estimado) : f.duracao,
      titulo: f.titulo || (servico?.nome ?? ""),
    }));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agenda"
        subtitle="Horários marcados por dia, com cliente, serviço e responsável"
        actions={
          podeEditar ? (
            <Button onClick={abrirNovo}>
              <Plus className="h-4 w-4" /> Novo agendamento
            </Button>
          ) : null
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-4">
          <Button variant="outline" size="icon" onClick={() => setDia((d) => somarDias(d, -1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Input
            type="date"
            value={dia}
            onChange={(e) => setDia(e.target.value || hojeISO())}
            className="w-[170px]"
          />
          <Button variant="outline" size="icon" onClick={() => setDia((d) => somarDias(d, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" onClick={() => setDia(hojeISO())}>
            Hoje
          </Button>
          <span className="ml-auto text-sm capitalize text-muted-foreground">
            {dataLongaBR(dia)} · {agendamentos.length} agendamento(s)
          </span>
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando agenda…</p>
      ) : agendamentos.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
              <CalendarDays className="h-5 w-5 text-muted-foreground" />
            </span>
            <div>
              <p className="font-semibold">Nenhum horário marcado neste dia</p>
              <p className="text-sm text-muted-foreground">
                Crie um agendamento com cliente, serviço e responsável. Nada é cobrado e nada vira
                ordem de serviço automaticamente.
              </p>
            </div>
            {podeEditar && (
              <Button onClick={abrirNovo}>
                <Plus className="h-4 w-4" /> Novo agendamento
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {agendamentos.map((a) => {
            const def = agendaStatusDef(a.status);
            return (
              <Card key={a.id}>
                <CardContent className="flex flex-wrap items-center gap-3 p-4">
                  <div className="flex min-w-[92px] flex-col">
                    <span className="text-lg font-bold text-foreground">{horaLocal(a.inicio)}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" /> {duracaoMin(a.inicio, a.fim)} min
                    </span>
                  </div>
                  <div className="min-w-[180px] flex-1">
                    <p className="font-semibold text-foreground">
                      {a.titulo ||
                        (a.servico_id ? nomeServico.get(a.servico_id) : null) ||
                        "Atendimento"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {[
                        a.cliente_id ? nomeCliente.get(a.cliente_id) : null,
                        a.veiculo_id ? nomeItem.get(a.veiculo_id) : null,
                        a.responsavel_id ? nomeResponsavel.get(a.responsavel_id) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || `Sem cliente ou ${segmento.rotulo.toLowerCase()} vinculado`}
                    </p>
                    {a.observacao && (
                      <p className="mt-1 text-xs text-muted-foreground">{a.observacao}</p>
                    )}
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
                      def.classe,
                    )}
                  >
                    {def.label}
                  </span>
                  {podeEditar && (
                    <div className="flex items-center gap-2">
                      <Select
                        value={a.status}
                        onValueChange={(v) =>
                          mudarStatus.mutate({ id: a.id, status: v as AgendaStatus })
                        }
                      >
                        <SelectTrigger className="w-[168px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {AGENDA_STATUS.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button variant="outline" onClick={() => abrirEdicao(a)}>
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => excluir.mutate(a.id)}
                        aria-label="Excluir agendamento"
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar agendamento" : "Novo agendamento"}</DialogTitle>
            <DialogDescription>
              Defina o horário e vincule cliente, {segmento.rotulo.toLowerCase()}, serviço e
              responsável. Tudo é opcional, menos data, hora e duração.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ag-dia">Data</Label>
                <Input
                  id="ag-dia"
                  type="date"
                  value={form.dia}
                  onChange={(e) => setForm((f) => ({ ...f, dia: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ag-hora">Hora</Label>
                <Input
                  id="ag-hora"
                  type="time"
                  value={form.hora}
                  onChange={(e) => setForm((f) => ({ ...f, hora: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ag-dur">Duração (min)</Label>
                <Input
                  id="ag-dur"
                  type="number"
                  min={5}
                  step={5}
                  value={form.duracao}
                  onChange={(e) => setForm((f) => ({ ...f, duracao: e.target.value }))}
                />
              </div>
            </div>

            {expediente.length > 0 && (
              <p className="text-xs text-muted-foreground">
                Expediente deste dia:{" "}
                {descreverDia(expediente, new Date(`${form.dia}T12:00:00`).getDay())}.
              </p>
            )}

            <div className="space-y-1.5">
              <Label>Cliente</Label>
              <Select
                value={form.clienteId}
                onValueChange={(v) => setForm((f) => ({ ...f, clienteId: v, itemId: SEM }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sem cliente" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SEM}>Sem cliente</SelectItem>
                  {clientes
                    .filter((c) => c.ativo || c.id === form.clienteId)
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{segmento.rotulo}</Label>
              <Select
                value={form.itemId}
                onValueChange={(v) => setForm((f) => ({ ...f, itemId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={`Sem ${segmento.rotulo.toLowerCase()}`} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SEM}>Sem {segmento.rotulo.toLowerCase()}</SelectItem>
                  {itensDoCliente.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      {rotuloItem(i)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Serviço</Label>
              <Select value={form.servicoId} onValueChange={escolherServico}>
                <SelectTrigger>
                  <SelectValue placeholder="Sem serviço" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SEM}>Sem serviço</SelectItem>
                  {servicos.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Responsável</Label>
              <Select
                value={form.responsavelId}
                onValueChange={(v) => setForm((f) => ({ ...f, responsavelId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sem responsável" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SEM}>Sem responsável</SelectItem>
                  {equipe
                    .filter((f) => f.ativo || f.id === form.responsavelId)
                    .map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.nome}
                        {f.funcao ? ` · ${f.funcao}` : ""}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ag-titulo">Título</Label>
              <Input
                id="ag-titulo"
                value={form.titulo}
                placeholder="Ex.: revisão, avaliação, orçamento"
                onChange={(e) => setForm((f) => ({ ...f, titulo: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Situação</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm((f) => ({ ...f, status: v as AgendaStatus }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {AGENDA_STATUS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ag-obs">Observação</Label>
              <Textarea
                id="ag-obs"
                rows={3}
                value={form.observacao}
                onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={() => salvar.mutate(form)} disabled={salvar.isPending}>
              {salvar.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
