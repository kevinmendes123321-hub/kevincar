import { MessageCircle } from "lucide-react";
import { format, parse, isValid } from "date-fns";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { brl } from "@/lib/financeiro";
import { linkWhatsapp, mensagemOS } from "@/lib/os-mensagens";

export type Devedor = {
  id: string;
  numero: number | null;
  cliente: string;
  telefone: string | null;
  data: string;
  total: number;
};

function dataBR(valor: string) {
  const d = parse(valor.slice(0, 10), "yyyy-MM-dd", new Date());
  return isValid(d) ? format(d, "dd/MM/yyyy") : valor;
}

export function ClientesDevendo({
  devedores,
  empresa,
}: {
  devedores: Devedor[];
  empresa: string;
}) {
  const total = devedores.reduce((a, d) => a + d.total, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Clientes devendo</CardTitle>
        <p className="text-sm text-muted-foreground">
          {devedores.length} pendência(s) · {brl(total)}
        </p>
      </CardHeader>
      <CardContent>
        {devedores.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nenhum valor pendente no período.
          </p>
        ) : (
          <div className="divide-y">
            {devedores.map((d) => (
              <div key={d.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{d.cliente}</p>
                  <p className="text-xs text-muted-foreground">
                    OS {d.numero ?? "—"} · {dataBR(d.data)}
                  </p>
                </div>
                <span className="text-sm font-semibold">{brl(d.total)}</span>
                {d.telefone && (
                  <Button size="icon" variant="ghost" asChild aria-label="Cobrar no WhatsApp">
                    <a
                      href={linkWhatsapp(
                        d.telefone,
                        mensagemOS("cobranca", {
                          empresa,
                          cliente: d.cliente,
                          numero: d.numero ? String(d.numero) : "—",
                          total: d.total,
                        }),
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle className="h-4 w-4 text-success" />
                    </a>
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
