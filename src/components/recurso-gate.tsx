import type { ReactNode } from "react";
import { Lock, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAcesso } from "@/hooks/use-acesso";
import { PLANO_LABEL, infoRecurso } from "@/lib/planos";

const WHATSAPP_UPGRADE =
  "https://wa.me/5500000000000?text=Quero%20fazer%20upgrade%20do%20meu%20plano%20Kevin%20Car";

/** Cartão de upsell mostrado no lugar do conteúdo bloqueado. */
export function RecursoBloqueado({ feature }: { feature: string }) {
  const info = infoRecurso(feature);
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
          <Lock className="h-5 w-5 text-muted-foreground" />
        </span>
        <h1 className="mt-4 text-lg font-bold text-foreground">{info.nome}</h1>
        <p className="mt-1 text-sm font-semibold text-primary">
          Recurso disponível no plano {PLANO_LABEL[info.plano]}.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">{info.beneficio}</p>
        <p className="mt-3 text-xs text-muted-foreground">
          Seus dados continuam guardados. Ao contratar o plano, tudo volta a aparecer.
        </p>
        <Button asChild className="mt-6 w-full">
          <a href={WHATSAPP_UPGRADE} target="_blank" rel="noreferrer">
            <Sparkles className="h-4 w-4" /> Quero o plano {PLANO_LABEL[info.plano]}
          </a>
        </Button>
      </div>
    </div>
  );
}

/** Diálogo de upsell (usado ao clicar em um item bloqueado do menu). */
export function RecursoBloqueadoDialog({
  feature,
  open,
  onOpenChange,
}: {
  feature: string | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const info = infoRecurso(feature ?? "");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4" /> {info.nome}
          </DialogTitle>
          <DialogDescription>
            Recurso disponível no plano {PLANO_LABEL[info.plano]}.
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{info.beneficio}</p>
        <DialogFooter className="p-6 pt-0">
          <Button asChild className="w-full">
            <a href={WHATSAPP_UPGRADE} target="_blank" rel="noreferrer">
              <Sparkles className="h-4 w-4" /> Fazer upgrade
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Cartão compacto de upsell, para bloquear apenas uma seção da página. */
export function UpsellCard({ feature, titulo }: { feature: string; titulo?: string }) {
  const info = infoRecurso(feature);
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-5 text-center">
      <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
        <Lock className="h-4 w-4 text-muted-foreground" />
      </span>
      <p className="mt-3 text-sm font-semibold text-foreground">{titulo ?? info.nome}</p>
      <p className="mt-1 text-xs font-medium text-primary">
        Disponível no plano {PLANO_LABEL[info.plano]}.
      </p>
      <p className="mt-2 text-xs text-muted-foreground">{info.beneficio}</p>
      <Button asChild size="sm" variant="outline" className="mt-4">
        <a href={WHATSAPP_UPGRADE} target="_blank" rel="noreferrer">
          <Sparkles className="h-4 w-4" /> Fazer upgrade
        </a>
      </Button>
    </div>
  );
}

/** Protege uma rota inteira: URL direta também cai aqui. */
export function RecursoGate({ feature, children }: { feature: string; children: ReactNode }) {
  const { temRecurso, isLoading, contexto } = useAcesso();

  if (isLoading || !contexto) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!temRecurso(feature)) return <RecursoBloqueado feature={feature} />;
  return <>{children}</>;
}
