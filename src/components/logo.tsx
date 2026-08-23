import logoClaro from "@/assets/gestorpro-logo.png.asset.json";
import logoEscuro from "@/assets/gestorpro-logo-dark.png.asset.json";
import { MARCA } from "@/lib/marca";
import { cn } from "@/lib/utils";
import { useTema } from "@/lib/tema";

export type LogoVariante = "completa" | "completa-escura" | "simbolo";

export const LOGO_URL: Record<LogoVariante, string> = {
  completa: logoClaro.url,
  "completa-escura": logoEscuro.url,
  // Servido pelo próprio site (public/), para carregar igual em preview e produção.
  simbolo: "/simbolo-gestorpro.png",
};

/**
 * Logo da plataforma Gestor Pro.
 * Use "simbolo" quando não houver espaço para a marca completa.
 */
export function Logo({
  variante = "completa",
  className,
}: {
  variante?: LogoVariante;
  className?: string;
}) {
  const { escuro } = useTema();
  const final: LogoVariante =
    variante === "completa" && escuro ? "completa-escura" : variante;
  return (
    <img
      src={LOGO_URL[final]}
      alt={MARCA.nome}
      className={cn("object-contain", className)}
      loading="eager"
      decoding="async"
    />
  );
}
