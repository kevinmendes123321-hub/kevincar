import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Pencil, Trash2, Users, Save } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/clientes")({
  head: () => ({
    meta: [
      { title: "Clientes | Barrão Auto Elétrica" },
      {
        name: "description",
        content: "Cadastro de clientes da Barrão Auto Elétrica com contatos, cidade e veículos vinculados.",
      },
      { property: "og:title", content: "Clientes | Barrão Auto Elétrica" },
      {
        property: "og:description",
        content: "Gerencie o cadastro de clientes e os veículos vinculados a cada um.",
      },
    ],
  }),
  component: ClientesPage,
});

type Cliente = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  cidade: string | null;
  observacoes: string | null;
  created_at: string;
};

type Form = {
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  observacoes: string;
};

const formVazio: Form = { nome: "", telefone: "", email: "", cidade: "", observacoes: "" };

function ClientesPage() {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [form, setForm] = useState<Form>(formVazio);
  const [salvando, setSalvando] = useState(false);
  const [excluir, setExcluir] = useState<Cliente | null>(null);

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

  const termo = busca.trim().toLowerCase();
  const filtrados = termo
    ? clientes.filter((c) =>
        [c.nome, c.telefone, c.cidade, c.email].some((v) => (v ?? "").toLowerCase().includes(termo)),
      )
    : clientes;

  function abrirNovo() {
    setEditando(null);
    setForm(formVazio);
    setAberto(true);
  }

  function abrirEdicao(cliente: Cliente) {
    setEditando(cliente);
    setForm({
      nome: cliente.nome,
      telefone: cliente.telefone ?? "",
      email: cliente.email ?? "",
      cidade: cliente.cidade ?? "",
      observacoes: cliente.observacoes ?? "",
    });
    setAberto(true);
  }

  async function salvar() {
    const nome = form.nome.trim();
    if (!nome) {
      toast.error("Informe o nome do cliente.");
      return;
    }
    setSalvando(true);
    const payload = {
      nome: nome.slice(0, 120),
      telefone: form.telefone.trim().slice(0, 40) || null,
      email: form.email.trim().slice(0, 160) || null,
      cidade: form.cidade.trim().slice(0, 80) || null,
      observacoes: form.observacoes.trim().slice(0, 500) || null,
    };

    const { error } = editando
      ? await supabase.from("clientes").update(payload).eq("id", editando.id)
      : await supabase.from("clientes").insert(payload);

    setSalvando(false);

    if (error) {
      toast.error("Não foi possível salvar o cliente.");
      return;
    }
    toast.success(editando ? "Cliente atualizado." : "Cliente cadastrado.");
    setAberto(false);
    void refetch();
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
        subtitle={`${clientes.length} clientes cadastrados`}
        actions={
          <Button onClick={abrirNovo}>
            <Plus /> Novo cliente
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, telefone ou cidade"
              className="pl-9"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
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
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">
                        {c.nome}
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
                            variant="warning"
                            size="icon"
                            aria-label={`Editar ${c.nome}`}
                            onClick={() => abrirEdicao(c)}
                          >
                            <Pencil />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            aria-label={`Excluir ${c.nome}`}
                            onClick={() => setExcluir(c)}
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

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar cliente" : "Novo cliente"}</DialogTitle>
            <DialogDescription>Preencha os dados do cliente e salve.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                value={form.nome}
                maxLength={120}
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Nome do cliente"
              />
            </div>
            <div>
              <Label htmlFor="telefone">Telefone</Label>
              <Input
                id="telefone"
                value={form.telefone}
                maxLength={40}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div>
              <Label htmlFor="cidade">Cidade</Label>
              <Input
                id="cidade"
                value={form.cidade}
                maxLength={80}
                onChange={(e) => setForm({ ...form, cidade: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                maxLength={160}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="obs">Observações</Label>
              <Textarea
                id="obs"
                value={form.observacoes}
                maxLength={500}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button onClick={salvar} disabled={salvando}>
              <Save /> {salvando ? "Salvando..." : "Salvar cliente"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
