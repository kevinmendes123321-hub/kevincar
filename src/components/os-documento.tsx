import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MARCA } from "@/lib/marca";
import { statusLabel } from "@/lib/os-status";
import { brl } from "@/lib/utils";

export type TipoDocumento = "orcamento" | "os" | "recibo";

export type ItemDocumento = {
  nome: string;
  tipo: string;
  quantidade: number;
  valor: number;
};

export type DadosDocumento = {
  empresa: string;
  numero: string;
  data: string;
  status: string;
  cliente?: string | null;
  telefone?: string | null;
  item?: string | null;
  /** rótulo do item conforme o segmento (Veículo, Bicicleta, Item…) */
  rotuloItem?: string;
  placa?: string | null;
  observacoes?: string | null;
  itens: ItemDocumento[];
  scanner: number;
  desconto: number;
  total: number;
  situacao_pagamento: string;
};

const TITULOS: Record<TipoDocumento, string> = {
  orcamento: "Orçamento",
  os: "Ordem de serviço",
  recibo: "Recibo",
};

function Linha({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  if (!valor) return null;
  return (
    <p className="text-sm">
      <span className="text-muted-foreground">{rotulo}: </span>
      <span className="font-medium">{valor}</span>
    </p>
  );
}

export function OsDocumento({
  open,
  onOpenChange,
  tipo,
  dados,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tipo: TipoDocumento;
  dados: DadosDocumento | null;
}) {
  if (!dados) return null;
  const maoObra = dados.itens
    .filter((i) => i.tipo !== "peca")
    .reduce((s, i) => s + i.valor * (i.quantidade || 1), 0);
  const pecas = dados.itens
    .filter((i) => i.tipo === "peca")
    .reduce((s, i) => s + i.valor * (i.quantidade || 1), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader className="no-print">
          <DialogTitle>
            {TITULOS[tipo]} — {dados.numero}
          </DialogTitle>
        </DialogHeader>

        <div className="area-impressao space-y-4 rounded-xl border bg-background p-5">
          <div className="flex items-start justify-between gap-4 border-b pb-3">
            <div>
              <p className="text-lg font-bold">{dados.empresa}</p>
              <p className="text-sm text-muted-foreground">{TITULOS[tipo]}</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-sm font-semibold">{dados.numero}</p>
              <p className="text-sm text-muted-foreground">{dados.data}</p>
            </div>
          </div>

          <div className="grid gap-1 sm:grid-cols-2">
            <Linha rotulo="Cliente" valor={dados.cliente} />
            <Linha rotulo="Telefone" valor={dados.telefone} />
            <Linha rotulo={dados.rotuloItem ?? "Item"} valor={dados.item} />
            <Linha rotulo="Placa" valor={dados.placa} />
            <Linha rotulo="Situação" valor={statusLabel(dados.status)} />
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-1">Descrição</th>
                <th className="py-1">Tipo</th>
                <th className="py-1 text-right">Qtd</th>
                <th className="py-1 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {dados.itens.map((i, idx) => (
                <tr key={`${i.nome}-${idx}`} className="border-b last:border-0">
                  <td className="py-1">{i.nome}</td>
                  <td className="py-1">{i.tipo === "peca" ? "Peça" : "Serviço"}</td>
                  <td className="py-1 text-right tabular-nums">{i.quantidade || 1}</td>
                  <td className="py-1 text-right tabular-nums">
                    {brl(i.valor * (i.quantidade || 1))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-1 border-t pt-2 text-sm">
            {maoObra > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Mão de obra</span>
                <span className="tabular-nums">{brl(maoObra)}</span>
              </div>
            )}
            {pecas > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Peças</span>
                <span className="tabular-nums">{brl(pecas)}</span>
              </div>
            )}
            {dados.scanner > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Scanner</span>
                <span className="tabular-nums">{brl(dados.scanner)}</span>
              </div>
            )}
            {dados.desconto > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Desconto</span>
                <span className="tabular-nums">- {brl(dados.desconto)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-1 text-base font-bold">
              <span>Total</span>
              <span className="tabular-nums">{brl(dados.total)}</span>
            </div>
            {tipo === "recibo" && (
              <p className="pt-2 text-sm">
                Recebemos o valor de <strong>{brl(dados.total)}</strong> referente aos serviços
                acima.
              </p>
            )}
            {tipo !== "recibo" && (
                <p className="pt-1 text-sm text-muted-foreground">
                  Situação: {dados.situacao_pagamento === "pago" ? "Quitado" : 
                             dados.situacao_pagamento === "pago_parcialmente" ? "Parcial" :
                             dados.situacao_pagamento === "cortesia" ? "Cortesia" :
                             dados.situacao_pagamento === "garantia" ? "Garantia" : "Em aberto"}
                </p>
            )}
          </div>

          {dados.observacoes && (
            <div className="border-t pt-2 text-sm">
              <p className="text-muted-foreground">Observações</p>
              <p>{dados.observacoes}</p>
            </div>
          )}

          {tipo !== "recibo" && (
            <div className="pt-8 text-center text-sm">
              <p className="mx-auto w-64 border-t pt-1">Assinatura do cliente</p>
            </div>
          )}

          <p className="pt-3 text-center text-[11px] text-muted-foreground">
            Documento emitido por {MARCA.nome}
          </p>
        </div>

        <DialogFooter className="no-print">
          <Button variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button className="min-h-11" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Imprimir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
