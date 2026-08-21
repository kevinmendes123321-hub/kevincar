import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Pencil, Trash2, Users, History, EyeOff, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ClienteDialog, type ClienteBasico } from "@/components/cliente-dialog";
import { HistoricoCliente } from "@/components/historico-cliente";
import { PageHeader } from "@/components/page-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";


export const Route = createFileRoute("/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes | Gestor Pro" },
      {
        name: "description",
        content: "Cadastro de clientes do Gestor Pro com contatos, cidade e veículos vinculados.",
      },
      { property: "og:title", content: "Clientes | Gestor Pro" },
      {
        property: "og:description",
        content: "Gerencie o cadastro de clientes e os veículos vinculados a cada um.",
      },
    ],
  }),
  component: ClientesPage,
});

type Cliente = ClienteBasico & {
  created_at: string;
  ativo: boolean;
};

function ClientesPage() {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [historico, setHistorico] = useState<Cliente | null>(null);
  const [excluir, setExcluir] = useState<Cliente | null>(null);
  const [mostrarInativos, setMostrarInativos] = useState(false);

  const { data: clientes = [], refetch, isLoading } = useQuery({
    queryKey: ["clientes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Cliente[];
    },
  });

  const ativos = clientes.filter((c) => c.ativo !== false);
  const visiveis = mostrarInativos ? clientes : ativos;

  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? visiveis.filter((c) =>
        [c.nome, c.telefone, c.cidade, c.email].some((v) => (v ?? "").toLowerCase().includes(termo)),
      )
    : visiveis;

  function abrirNovo() {
    setEditando(null);
    setAberto(true);
  }

  function abrirEdicao(cliente: Cliente) {
    setEditando(cliente);
    setAberto(true);
  }

  async function alternarAtivo(cliente: Cliente) {
    const novo = !(cliente.ativo !== false);
    const { error } = await supabase.from("clientes").update({ ativo: novo }).eq("id", cliente.id);
    if (error) {
      toast.error("Não foi possível atualizar o cliente.");
      return;
    }
    toast.success(novo ? "Cliente reativado." : "Cliente inativado. O histórico foi preservado.");
    void refetch();
  }

  async function tentarExcluir(cliente: Cliente) {
    const [{ count: itens }, { count: lancs }] = await Promise.all([
      supabase
        .from("veiculos")
        .select("id", { count: "exact", head: true })
        .eq("cliente_id", cliente.id),
      supabase
        .from("lancamentos")
        .select("id", { count: "exact", head: true })
        .eq("cliente_id", cliente.id),
    ]);

    if ((itens ?? 0) > 0 || (lancs ?? 0) > 0) {
      toast.error(
        "Este cliente tem itens ou ordens de serviço vinculados. Use “Inativar cliente” para preservar o histórico.",
      );
      return;
    }
    setExcluir(cliente);
  }

  async function confirmarExclusao() {
    if (!excluir) return;
    const { error } = await supabase.from("clientes").delete().eq("id", excluir.id);
    setExcluir(null);
    if (error) {
      toast.error("Não foi possível excluir o cliente.");
      return;
    }
    toast.success("Cliente excluído.");
    void refetch();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        subtitle={`${ativos.length} clientes ativos${
          clientes.length - ativos.length > 0 ? ` · ${clientes.length - ativos.length} inativos` : ""
        }`}
        actions={
          <Button onClick={abrirNovo}>
            <Plus /> Novo cliente
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, telefone ou cidade"
                className="pl-9"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            </div>
            <Button
              variant={mostrarInativos ? "default" : "outline"}
              size="sm"
              onClick={() => setMostrarInativos((v) => !v)}
            >
              <EyeOff className="h-4 w-4" /> Mostrar inativos
            </Button>
          </div>

          {filtrados.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-dashed py-12 text-center">
              <Users className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {isLoading
                  ? "Carregando clientes..."
                  : termo
                    ? "Nenhum cliente encontrado para essa busca."
                    : "Nenhum cliente cadastrado ainda."}
              </p>
              {!isLoading && !termo && (
                <Button onClick={abrirNovo}>
                  <Plus /> Cadastrar primeiro cliente
                </Button>
              )}
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Telefone</TableHead>
                    <TableHead className="hidden md:table-cell">E-mail</TableHead>
                    <TableHead className="hidden sm:table-cell">Cidade</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtrados.map((c) => (
                    <TableRow key={c.id} className={c.ativo === false ? "opacity-60" : undefined}>
                      <TableCell className="font-medium">
                        {c.nome}
                        {c.ativo === false && (
                          <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                            Inativo
                          </span>
                        )}
                        {c.observacoes && (
                          <span className="block text-xs text-muted-foreground">{c.observacoes}</span>
                        )}
                      </TableCell>
                      <TableCell>{c.telefone ?? "—"}</TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">
                        {c.email ?? "—"}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{c.cidade ?? "—"}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Histórico de ${c.nome}`}
                            onClick={() => setHistorico(c)}
                          >
                            <History />
                          </Button>
                          <Button
                            variant="warning"
                            size="icon"
                            aria-label={`Editar ${c.nome}`}
                            onClick={() => abrirEdicao(c)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="secondary"
                            size="icon"
                            aria-label={
                              c.ativo === false ? `Reativar ${c.nome}` : `Inativar ${c.nome}`
                            }
                            onClick={() => void alternarAtivo(c)}
                          >
                            {c.ativo === false ? <RotateCcw /> : <EyeOff />}
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            aria-label={`Excluir ${c.nome}`}
                            onClick={() => void tentarExcluir(c)}
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <ClienteDialog
        open={aberto}
        onOpenChange={setAberto}
        cliente={editando}
        onSaved={() => void refetch()}
      />

      <HistoricoCliente cliente={historico} onOpenChange={(o) => !o && setHistorico(null)} />

      <AlertDialog open={excluir !== null} onOpenChange={(o) => !o && setExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cliente</AlertDialogTitle>
            <AlertDialogDescription>
              {excluir ? `Tem certeza que deseja excluir ${excluir.nome}? Essa ação não pode ser desfeita.` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={confirmarExclusao}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

