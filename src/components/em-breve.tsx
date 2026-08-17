import { Construction } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

export function EmBreve({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} subtitle={subtitle} />
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-warning/25 text-warning-foreground">
            <Construction className="h-6 w-6" />
          </span>
          <p className="text-lg font-semibold text-foreground">Módulo em construção</p>
          <p className="max-w-md text-sm text-muted-foreground">
            Esta etapa entra na próxima entrega. Dashboard, clientes e veículos já estão prontos
            para uso.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
