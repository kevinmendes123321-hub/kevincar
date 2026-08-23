
import { cn } from "@/lib/utils";
import * as React from "react";

export interface LogoProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  symbolOnly?: boolean;
}

export function Logo({ symbolOnly = false, className, ...props }: LogoProps) {
  return (
    <img
      src={symbolOnly ? "/simbolo-gestorpro.png" : "/logo-gestorpro.png"}
      alt="Gestor Pro"
      className={cn("h-8 w-auto", className)}
      {...props}
    />
  );
}
