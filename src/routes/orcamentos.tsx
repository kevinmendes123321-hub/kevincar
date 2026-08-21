import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/orcamentos")({
  head: () => ({
    meta: [
      { title: "Orçamentos | Gestor Pro" },
      { name: "description", content: "Propostas de serviço e aprovação do cliente no Gestor Pro." },
      { property: "og:title", content: "Orçamentos | Gestor Pro" },
      { property: "og:description", content: "Propostas de serviço e aprovação do cliente." },
    ],
  }),
  component: OrcamentosPage,
});

function OrcamentosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Orçamentos"
        subtitle="Propostas de serviço e aprovação do cliente"
      />
      <Card>
        <CardContent className="flex flex-col items-start gap-3 p-6">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
            <FileText className="h-5 w-5" />
          </span>
          <div>
            <p className="font-semibold">Os orçamentos ficam dentro da ordem de serviço</p>
            <p className="text-sm text-muted-foreground">
              A mesma OS muda de status até virar serviço aprovado, sem duplicar registro nem
              número. Veja abaixo apenas as OS em fase de orçamento.
            </p>
          </div>
          <Button asChild>
            <Link to="/ordens" search={{ status: "orcamento" }}>
              Abrir orçamentos em /ordens
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
