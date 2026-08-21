import { createFileRoute } from "@tanstack/react-router";
import { RecursoGate } from "@/components/recurso-gate";
import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, ArrowDownUp, History, Package, Pencil, Plus, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ProdutoForm } from "@/components/produto-form";
import { EstoqueMovimentoDialog } from "@/components/estoque-movimento-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { brl } from "@/lib/utils";
import { useAcesso } from "@/hooks/use-acesso";
import { useOrganizacao } from "@/lib/servicos-catalogo";

import {
  estoqueBaixo,
  qtdFmt,
  ROTULO_MOVIMENTACAO,
  useMovimentacoes,
  useProdutos,
  type Produto,
} from "@/lib/estoque";
import { excluirOuInativarProduto } from "@/lib/estoque.functions";

export const Route = createFileRoute("/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque | Gestor Pro" },
      {
        name: "description",
        content:
          "Controle de peças e produtos: saldo, estoque mínimo, entradas, ajustes e baixa automática pelas ordens de serviço.",
      },
      { property: "og:title", content: "Estoque | Gestor Pro" },
      {
        property: "og:description",
        content: "Peças e produtos com saldo, histórico e baixa automática nas ordens de serviço.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <RecursoGate feature="estoque">
      <EstoquePage />
    </RecursoGate>
  ),
});

function EstoquePage() {
  const qc = useQueryClient();
  const { pode } = useAcesso();
  const podeFinanceiro = pode("financeiro.ver");
  const { data: produtos = [], isLoading } = useProdutos(false);
  const { data: org } = useOrganizacao();
  const excluir = useServerFn(excluirOuInativarProduto);


  const [busca, setBusca] = useState("");
  const [soBaixo, setSoBaixo] = useState(false);
  const [soAtivos, setSoAtivos] = useState(true);
  const [formAberto, setFormAberto] = useState(false);
  const [editando, setEditando] = useState<Produto | null>(null);
  const [movimento, setMovimento] = useState<{ produto: Produto; tipo: "entrada" | "ajuste" } | null>(
    null,
  );
  const [historicoDe, setHistoricoDe] = useState<Produto | null>(null);
  const { data: movimentacoes = [] } = useMovimentacoes(historicoDe?.id ?? null);

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return produtos.filter((p) => {
      if (soAtivos && !p.ativo) return false;
      if (soBaixo && !estoqueBaixo(p)) return false;
      if (!termo) return true;
      return (
        p.nome.toLowerCase().includes(termo) ||
        (p.sku ?? "").toLowerCase().includes(termo) ||
        (p.categoria ?? "").toLowerCase().includes(termo)
      );
    });
  }, [produtos, busca, soBaixo, soAtivos]);

  const totais = useMemo(() => {
    const ativos = produtos.filter((p) => p.ativo);
    return {
      itens: ativos.length,
      baixo: ativos.filter(estoqueBaixo).length,
      valor: ativos.reduce((s, p) => s + Number(p.quantidade) * Number(p.preco_custo), 0),
    };
  }, [produtos]);

  const remover = useMutation({
    mutationFn: async (p: Produto) => excluir({ data: { produtoId: p.id } }),
    onSuccess: (r) => {
      toast.success(
        r.acao === "excluido"
          ? "Produto excluído"
          : "Produto inativado — ele tem histórico e não pode ser excluído",
      );
      qc.invalidateQueries({ queryKey: ["produtos"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Estoque"
        subtitle="Peças e produtos com saldo, mínimo e baixa automática pelas ordens de serviço"
        actions={
          <Button
            onClick={() => {
              setEditando(null);
              setFormAberto(true);
            }}
          >
            <Plus className="h-4 w-4" /> Novo produto
          </Button>
        }
      />

      <div className={`grid gap-3 ${podeFinanceiro ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Produtos ativos</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{totais.itens}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Estoque baixo</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-semibold">{totais.baixo}</CardContent>
        </Card>
        {podeFinanceiro && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                Valor em estoque (custo)
              </CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-semibold">{brl(totais.valor)}</CardContent>
          </Card>
        )}
      </div>


      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              className="max-w-xs"
              placeholder="Buscar por nome, SKU ou categoria"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
            <Button
              variant={soBaixo ? "default" : "outline"}
              size="sm"
              onClick={() => setSoBaixo((v) => !v)}
            >
              <AlertTriangle className="h-4 w-4" /> Estoque baixo
            </Button>
            <Button
              variant={soAtivos ? "default" : "outline"}
              size="sm"
              onClick={() => setSoAtivos((v) => !v)}
            >
              Somente ativos
            </Button>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : lista.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
              <Package className="h-8 w-8" />
              <p className="text-sm">Nenhum produto encontrado.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produto</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead className="text-right">Mínimo</TableHead>
                  {podeFinanceiro && <TableHead className="text-right">Custo</TableHead>}
                  {podeFinanceiro && <TableHead className="text-right">Venda</TableHead>}

                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="font-medium">{p.nome}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.sku ? `SKU ${p.sku}` : "sem SKU"}
                        {!p.ativo && " · inativo"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.categoria ?? "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {estoqueBaixo(p) ? (
                        <Badge variant="destructive">{qtdFmt(p.quantidade)}</Badge>
                      ) : (
                        qtdFmt(p.quantidade)
                      )}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {qtdFmt(p.estoque_minimo)}
                    </TableCell>
                    {podeFinanceiro && (
                      <TableCell className="text-right">{brl(p.preco_custo)}</TableCell>
                    )}
                    {podeFinanceiro && (
                      <TableCell className="text-right">{brl(p.preco_venda)}</TableCell>
                    )}

                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Entrada"
                          onClick={() => setMovimento({ produto: p, tipo: "entrada" })}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Ajustar saldo"
                          onClick={() => setMovimento({ produto: p, tipo: "ajuste" })}
                        >
                          <ArrowDownUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Histórico"
                          onClick={() => setHistoricoDe(p)}
                        >
                          <History className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Editar"
                          onClick={() => {
                            setEditando(p);
                            setFormAberto(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Excluir ou inativar"
                          onClick={() => remover.mutate(p)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ProdutoForm
        aberto={formAberto}
        onOpenChange={setFormAberto}
        produto={editando}
        tipoNegocio={org?.tipo_negocio ?? null}
        produtos={produtos}
      />

      <EstoqueMovimentoDialog
        produto={movimento?.produto ?? null}
        tipo={movimento?.tipo ?? "entrada"}
        onOpenChange={(v) => !v && setMovimento(null)}
      />

      <Dialog open={Boolean(historicoDe)} onOpenChange={(v) => !v && setHistoricoDe(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Histórico de estoque</DialogTitle>
            <DialogDescription>{historicoDe?.nome}</DialogDescription>
          </DialogHeader>
          {movimentacoes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma movimentação ainda.</p>
          ) : (
            <ul className="space-y-2">
              {movimentacoes.map((m) => (
                <li key={m.id} className="rounded-lg border p-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{ROTULO_MOVIMENTACAO[m.tipo]}</span>
                    <span
                      className={
                        m.tipo === "saida_os" ? "text-destructive" : "text-success"
                      }
                    >
                      {m.tipo === "saida_os" ? "-" : "+"}
                      {qtdFmt(m.quantidade)}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(m.created_at).toLocaleString("pt-BR")} · saldo{" "}
                    {qtdFmt(m.saldo_apos)}
                    {m.motivo ? ` · ${m.motivo}` : ""}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
