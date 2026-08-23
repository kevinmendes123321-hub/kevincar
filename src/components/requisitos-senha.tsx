import { Check, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { avaliarSenha, SENHAS_DIFERENTES } from "@/lib/senha-forte";

type Props = {
  senha: string;
  confirmar?: string;
  className?: string;
};

/** Mostra em tempo real quais requisitos de senha ainda faltam. */
export function RequisitosSenha({ senha, confirmar, className }: Props) {
  const requisitos = avaliarSenha(senha);
  const mostrarConfirmacao = confirmar !== undefined && confirmar.length > 0;
  const confereOk = mostrarConfirmacao ? senha === confirmar : true;

  if (senha.length === 0 && !mostrarConfirmacao) return null;

  return (
    <ul className={cn("space-y-1 text-xs", className)} aria-live="polite">
      {requisitos.map((r) => (
        <li
          key={r.id}
          className={cn(
            "flex items-center gap-1.5",
            r.ok ? "text-success" : "text-muted-foreground",
          )}
        >
          {r.ok ? (
            <Check className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <X className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{r.label}</span>
        </li>
      ))}
      {mostrarConfirmacao && (
        <li
          className={cn(
            "flex items-center gap-1.5",
            confereOk ? "text-success" : "text-destructive",
          )}
        >
          {confereOk ? (
            <Check className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <X className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{confereOk ? "As senhas conferem" : SENHAS_DIFERENTES}</span>
        </li>
      )}
    </ul>
  );
}
