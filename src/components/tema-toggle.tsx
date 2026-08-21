import { Moon, Sun, Laptop } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTema, type Tema } from "@/lib/tema";

/** Botão rápido de alternância claro/escuro (cabeçalho). */
export function TemaToggle({ className }: { className?: string }) {
  const { escuro, alternar } = useTema();
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={alternar}
      className={cn("h-9 w-9", className)}
      aria-label={escuro ? "Ativar tema claro" : "Ativar tema escuro"}
      title={escuro ? "Tema claro" : "Tema escuro"}
    >
      {escuro ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

const OPCOES: { valor: Tema; rotulo: string; Icone: typeof Sun }[] = [
  { valor: "claro", rotulo: "Claro", Icone: Sun },
  { valor: "escuro", rotulo: "Escuro", Icone: Moon },
  { valor: "sistema", rotulo: "Sistema", Icone: Laptop },
];

/** Seletor com as três opções (Configurações → Aparência). */
export function TemaSeletor() {
  const { tema, setTema } = useTema();
  return (
    <div role="group" aria-label="Tema da interface" className="flex flex-wrap gap-2">
      {OPCOES.map(({ valor, rotulo, Icone }) => (
        <Button
          key={valor}
          type="button"
          variant={tema === valor ? "default" : "outline"}
          onClick={() => setTema(valor)}
          aria-pressed={tema === valor}
          className="gap-2"
        >
          <Icone className="h-4 w-4" />
          {rotulo}
        </Button>
      ))}
    </div>
  );
}
