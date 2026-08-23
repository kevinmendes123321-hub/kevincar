import { cn } from "@/lib/utils";
import * as React from "react";

export interface LogoProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  symbolOnly?: boolean;
  variante?: "completa" | "simbolo" | "completa-escura";
}

export function Logo({ symbolOnly = false, variante, className, ...props }: LogoProps) {
  const isSymbol = symbolOnly || variante === "simbolo";
  return (
    <img
      src={isSymbol ? "/simbolo-gestorpro.png" : "/logo-gestorpro.png"}
      alt="Gestor Pro"
      className={cn("h-8 w-auto", className)}
      {...props}
    />
  );
}
