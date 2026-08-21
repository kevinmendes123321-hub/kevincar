import type { ComponentType, ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
import { cn } from "@/lib/utils";

/** Wrapper padrão de tabela: rolagem horizontal sem quebrar a página no celular. */
export function ResponsiveTable({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full max-w-full overflow-x-auto overscroll-x-contain", className)}>
      <div className="min-w-[36rem]">{children}</div>
    </div>
  );
}

/** Estado vazio padrão. */
export function EmptyState({
  icon: Icon,
  titulo,
  descricao,
  acao,
  className,
}: {
  icon?: ComponentType<{ className?: string }>;
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border px-4 py-10 text-center",
        className,
      )}
    >
      {Icon && <Icon className="h-8 w-8 text-muted-foreground" />}
      <p className="text-sm font-semibold text-foreground">{titulo}</p>
      {descricao && <p className="max-w-sm text-sm text-muted-foreground">{descricao}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}

/** Esqueleto padrão de carregamento de listas/tabelas. */
export function TableSkeleton({ linhas = 5, colunas = 4 }: { linhas?: number; colunas?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-live="polite">
      <span className="sr-only">Carregando…</span>
      {Array.from({ length: linhas }).map((_, i) => (
        <div key={i} className="flex gap-3">
          {Array.from({ length: colunas }).map((__, j) => (
            <Skeleton key={j} className={cn("h-9 flex-1", j === 0 && "max-w-[40%]")} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function LoadingInline({ texto = "Carregando…" }: { texto?: string }) {
  return (
    <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground" aria-live="polite">
      <Loader2 className="h-4 w-4 animate-spin" /> {texto}
    </div>
  );
}

/** Confirmação padrão de ações destrutivas. */
export function ConfirmDialog({
  open,
  onOpenChange,
  titulo,
  descricao,
  confirmar = "Confirmar",
  cancelar = "Cancelar",
  destrutivo = true,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  titulo: string;
  descricao?: string;
  confirmar?: string;
  cancelar?: string;
  destrutivo?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          {descricao && <AlertDialogDescription>{descricao}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">{cancelar}</AlertDialogCancel>
          <AlertDialogAction
            className={cn(
              "min-h-11",
              destrutivo && "bg-destructive text-destructive-foreground hover:bg-destructive/90",
            )}
            onClick={onConfirm}
          >
            {confirmar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

type IconButtonProps = React.ComponentProps<typeof Button> & {
  /** obrigatório: nome acessível do botão só com ícone */
  label: string;
};

/** Botão só com ícone: sempre acessível e com área de toque de 44px. */
export function IconButton({ label, className, variant = "ghost", ...props }: IconButtonProps) {
  return (
    <Button
      {...props}
      variant={variant}
      size="icon"
      aria-label={label}
      title={label}
      className={cn("h-11 w-11 min-h-11 min-w-11", className)}
    />
  );
}
