import { Check, Copy, QrCode } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface PixCheckoutProps {
  qrImagem: string; // Base64
  qrPayload: string; // Copia e cola
  valor: number;
  vencimento: string | null;
}

export function PixCheckout({ qrImagem, qrPayload, valor, vencimento }: PixCheckoutProps) {
  const [copiou, setCopiou] = useState(false);

  const copiar = () => {
    navigator.clipboard.writeText(qrPayload);
    setCopiou(true);
    toast.success("Código Pix copiado!");
    setTimeout(() => setCopiou(false), 2000);
  };

  return (
    <div className="flex flex-col items-center gap-6 p-6 animate-in fade-in zoom-in-95 duration-300">
      <div className="text-center space-y-1">
        <h3 className="text-lg font-bold">Pague com Pix</h3>
        <p className="text-sm text-muted-foreground">
          Valor: <span className="font-bold text-foreground">R$ {valor.toFixed(2).replace(".", ",")}</span>
        </p>
        {vencimento && (
          <p className="text-xs text-muted-foreground">
            Vencimento: {new Date(vencimento + "T23:59:59").toLocaleDateString("pt-BR")}
          </p>
        )}
      </div>

      <div className="relative overflow-hidden rounded-2xl border-4 border-primary/20 bg-white p-4 shadow-xl">
        <img
          src={`data:image/png;base64,${qrImagem}`}
          alt="QR Code Pix"
          className="h-48 w-48 object-contain"
        />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-white/60">
           <QrCode className="h-12 w-12 text-primary" />
        </div>
      </div>

      <div className="w-full space-y-4">
        <div className="space-y-2 text-center">
          <p className="text-xs text-muted-foreground uppercase font-bold tracking-wider">Pix Copia e Cola</p>
          <div className="relative flex items-center rounded-xl border bg-muted/30 p-1">
             <code className="flex-1 truncate px-3 text-[10px] font-mono text-muted-foreground">
               {qrPayload}
             </code>
             <Button 
               size="sm" 
               className="h-9 rounded-lg"
               onClick={copiar}
             >
               {copiou ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
               <span className="ml-2 hidden sm:inline">Copiar</span>
             </Button>
          </div>
        </div>

        <div className="rounded-xl bg-primary/5 border border-primary/10 p-4 text-center">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Abra o app do seu banco, escolha <strong>Pix</strong> e depois <strong>Ler QR Code</strong> ou <strong>Pix Copia e Cola</strong>. O acesso é liberado logo após a confirmação.
          </p>
        </div>
      </div>
    </div>
  );
}
