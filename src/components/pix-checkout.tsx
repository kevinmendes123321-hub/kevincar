import { Check, Copy, Info } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { brl, cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface PixCheckoutProps {
  qrImagem: string; // Base64
  qrPayload: string; // Copia e cola
  valor: number;
  vencimento: string | null;
  planoNome?: string | null;
}

export function PixCheckout({ qrImagem, qrPayload, valor, vencimento, planoNome }: PixCheckoutProps) {
  const [copiou, setCopiou] = useState(false);

  const copiar = () => {
    navigator.clipboard.writeText(qrPayload);
    setCopiou(true);
    toast.success("Código Pix copiado!");
    setTimeout(() => setCopiou(false), 2000);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-2 sm:p-4 animate-in fade-in zoom-in-95 duration-300 w-full max-w-md mx-auto">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">Checkout Pix</h3>
        <p className="text-sm text-muted-foreground leading-relaxed px-4">
          Escaneie o QR Code ou copie o código Pix abaixo.
        </p>
      </div>

      {/* QR Code Container */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-[2rem] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
        <div className="relative overflow-hidden rounded-[1.8rem] border border-emerald-500/10 bg-white p-6 shadow-2xl">
          <img
            src={`data:image/png;base64,${qrImagem}`}
            alt="QR Code Pix"
            className="w-[180px] h-[180px] sm:w-[220px] sm:h-[220px] object-contain transition-transform duration-500 group-hover:scale-[1.02]"
          />
        </div>
      </div>

      {/* Info Plano/Valor */}
      <div className="flex flex-col items-center gap-1 w-full py-2 border-y border-border/40">
        {planoNome && (
          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Plano {planoNome}
          </span>
        )}
        <span className="text-2xl font-black text-foreground">
          {brl(valor)}
        </span>
      </div>

      {/* Copia e Cola */}
      <div className="w-full space-y-3">
        <div className="flex items-center justify-between px-1">
          <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            Pix Copia e Cola
          </label>
        </div>
        
        <div className="relative group">
          <div className="absolute inset-0 bg-emerald-500/5 rounded-xl blur-sm opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="relative flex flex-col gap-2 rounded-xl border border-border/60 bg-muted/30 p-3 transition-colors group-hover:border-emerald-500/30">
            <div className="max-h-[80px] overflow-y-auto scrollbar-none">
              <code className="text-[11px] font-mono leading-relaxed text-muted-foreground break-all whitespace-pre-wrap select-all">
                {qrPayload}
              </code>
            </div>
          </div>
        </div>

        <Button 
          onClick={copiar}
          className={cn(
            "w-full h-12 rounded-xl text-sm font-bold transition-all duration-300 shadow-lg shadow-emerald-500/10",
            copiou 
              ? "bg-emerald-600 hover:bg-emerald-600 text-white" 
              : "bg-emerald-500 hover:bg-emerald-600 text-white"
          )}
        >
          <AnimatePresence mode="wait">
            {copiou ? (
              <motion.div 
                key="check"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="flex items-center gap-2"
              >
                <Check className="h-4 w-4 stroke-[3]" />
                Copiado com sucesso!
              </motion.div>
            ) : (
              <motion.div 
                key="copy"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.5, opacity: 0 }}
                className="flex items-center gap-2"
              >
                <Copy className="h-4 w-4 stroke-[2.5]" />
                Copiar código Pix
              </motion.div>
            )}
          </AnimatePresence>
        </Button>
      </div>

      {/* Instruções Finais */}
      <div className="space-y-4 w-full">
        <div className="rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 p-4">
          <p className="text-[11px] text-muted-foreground leading-relaxed text-center">
            Abra o app do seu banco, escolha <strong>Pix</strong> e pague usando o <strong>QR Code</strong> ou o <strong>código copia e cola</strong>.
          </p>
        </div>

        {vencimento && (
          <div className="flex items-center justify-center gap-1.5 text-muted-foreground/60">
            <Info className="h-3 w-3" />
            <span className="text-[10px] font-medium italic">
              Expira em: {new Date(vencimento + "T23:59:59").toLocaleDateString("pt-BR")}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
