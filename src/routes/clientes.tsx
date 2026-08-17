import { createFileRoute } from "@tanstack/react-router";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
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
import { clientes } from "@/lib/mock-data";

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

function ClientesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Clientes"
        subtitle={`${clientes.length} clientes cadastrados`}
        actions={
          <Button>
            <Plus /> Novo cliente
          </Button>
        }
      />

      <Card>
        <CardContent className="p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Buscar por nome, telefone ou cidade" className="pl-9" />
          </div>

          <div className="mt-4 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead className="hidden md:table-cell">E-mail</TableHead>
                  <TableHead className="hidden sm:table-cell">Cidade</TableHead>
                  <TableHead>Veículos</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientes.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">
                      {c.nome}
                      <span className="block text-xs text-muted-foreground">Cliente desde {c.desde}</span>
                    </TableCell>
                    <TableCell>{c.telefone}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{c.email}</TableCell>
                    <TableCell className="hidden sm:table-cell">{c.cidade}</TableCell>
                    <TableCell>{c.veiculos}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button variant="warning" size="icon" aria-label="Editar cliente">
                          <Pencil />
                        </Button>
                        <Button variant="destructive" size="icon" aria-label="Excluir cliente">
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
