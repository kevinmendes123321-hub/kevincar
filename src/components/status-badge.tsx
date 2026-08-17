import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  "Em serviço": "bg-primary/15 text-success",
  "Aguardando peça": "bg-warning/25 text-warning-foreground",
  Pronto: "bg-accent/20 text-accent-foreground",
  Entregue: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        styles[status] ?? "bg-muted text-muted-foreground",
      )}
    >
      {status}
    </span>
  );
}
