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
      {escuro ? <Sun className="h-5 w-5 text-yellow-400" /> : <Moon className="h-5 w-5 text-slate-700" />}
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
    <div role="group" aria-label="Tema da interface" className="flex flex-wrap gap-3">
      {OPCOES.map(({ valor, rotulo, Icone }) => {
        const ativo = tema === valor;
        return (
          <Button
            key={valor}
            type="button"
            variant={ativo ? "default" : "outline"}
            onClick={() => setTema(valor)}
            aria-pressed={ativo}
            className={cn(
              "flex-1 min-w-[120px] gap-2.5 h-11 rounded-xl transition-all duration-200",
              ativo 
                ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/20" 
                : "border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-900 dark:border-emerald-900/30 dark:bg-emerald-950/10 dark:hover:bg-emerald-950/30 dark:text-muted-foreground dark:hover:text-foreground"
            )}
          >
            <Icone className={cn("h-4 w-4", ativo ? "text-white" : "text-emerald-500/70")} />
            <span className="font-medium">{rotulo}</span>
          </Button>
        );
      })}
    </div>
  );
}
