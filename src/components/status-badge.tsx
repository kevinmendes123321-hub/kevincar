import { cn } from "@/lib/utils";
import { statusDef } from "@/lib/os-status";

const styles: Record<string, string> = {
  "Em serviço": "bg-primary/15 text-success",
  "Aguardando peça": "bg-warning/25 text-warning-foreground",
  Pronto: "bg-accent/20 text-accent-foreground",
  Entregue: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  const def = statusDef(status);
  const conhecido = def.value === status;
  const classe = conhecido ? def.classe : (styles[status] ?? "bg-muted text-muted-foreground");
  const texto = conhecido ? def.label : status;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        classe,
      )}
    >
      {texto}
    </span>
  );
}
