import { useState, useImperativeHandle, forwardRef, memo, useCallback, useEffect } from "react";
import { CreditCard, User, Calendar, Lock, MapPin, Hash, Phone, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { digitos, formatarCep } from "@/lib/cobranca";
import { mascararTelefone, normalizarTelefoneEntrada } from "@/lib/telefone";

export type CartaoData = {
  holderName: string;
  number: string;
  expiryMonth: string;
  expiryYear: string;
  ccv: string;
  cep: string;
  addressNumber: string;
  phone: string;
  // Campos preenchidos automaticamente via CEP
  endereco?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
};

interface CartaoFormProps {
  onSubmit: (data: CartaoData) => void;
  disabled?: boolean;
  initialPhone?: string;
  initialCep?: string;
  initialAddressNumber?: string;
}

export const CartaoForm = memo(forwardRef<{ submit: () => void }, CartaoFormProps>(
  ({ onSubmit, disabled, initialPhone, initialCep, initialAddressNumber }, ref) => {
    const [holderName, setHolderName] = useState("");
    const [number, setNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [ccv, setCcv] = useState("");
    const [cep, setCep] = useState(initialCep || "");
    const [addressNumber, setAddressNumber] = useState(initialAddressNumber || "");
    const [phone, setPhone] = useState(initialPhone || "");
    
    // Estados para preenchimento automático via CEP (ocultos)
    const [endereco, setEndereco] = useState("");
    const [bairro, setBairro] = useState("");
    const [cidade, setCidade] = useState("");
    const [uf, setUf] = useState("");
    const [buscandoCep, setBuscandoCep] = useState(false);

    useEffect(() => {
      if (initialPhone) setPhone(initialPhone);
      if (initialCep) setCep(initialCep);
      if (initialAddressNumber) setAddressNumber(initialAddressNumber);
    }, [initialPhone, initialCep, initialAddressNumber]);

    const buscarCep = useCallback(async (valor: string) => {
      const v = digitos(valor);
      if (v.length !== 8) return;
      setBuscandoCep(true);
      try {
        const r = await fetch(`https://viacep.com.br/ws/${v}/json/`);
        const d = await r.json();
        if (d?.erro) return;
        setEndereco(d.logradouro || "");
        setBairro(d.bairro || "");
        setCidade(d.localidade || "");
        setUf(d.uf || "");
      } catch (err) {
        console.error("Erro ao buscar CEP:", err);
      } finally {
        setBuscandoCep(false);
      }
    }, []);

    const formatCardNumber = (value: string) => {
      const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
      const matches = v.match(/\d{4,16}/g);
      const match = (matches && matches[0]) || "";
      const parts = [];
      for (let i = 0, len = match.length; i < len; i += 4) {
        parts.push(match.substring(i, i + 4));
      }
      return parts.length ? parts.join(" ") : value;
    };

    const formatExpiry = (value: string) => {
      const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
      if (v.length >= 2) {
        return `${v.substring(0, 2)}/${v.substring(2, 4)}`;
      }
      return v;
    };

    const handleFormSubmit = (e?: React.FormEvent) => {
      e?.preventDefault();
      const [month, year] = expiry.split("/");
      onSubmit({
        holderName,
        number: number.replace(/\s/g, ""),
        expiryMonth: month || "",
        expiryYear: year ? `20${year}` : "",
        ccv,
        cep: digitos(cep),
        addressNumber,
        phone: digitos(phone),
        endereco,
        bairro,
        cidade,
        uf
      });
    };

    useImperativeHandle(ref, () => ({
      submit: () => handleFormSubmit(),
    }));

    const inputClasses = "safari-input-fix h-[50px] rounded-[12px] border-gray-100 bg-white pl-11 text-base text-foreground placeholder:text-gray-400 focus-visible:ring-primary/20 focus-visible:border-primary transition-all dark:bg-black/20 dark:border-gray-800";

    return (
      <form onSubmit={handleFormSubmit} className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
        <div className="space-y-2">
          <Label htmlFor="holderName" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">
            Nome no cartão
          </Label>
          <div className="relative group">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-colors group-focus-within:text-primary" />
            <Input
              id="holderName"
              placeholder="Ex: JOAO A SILVA"
              className={cn(inputClasses, "w-full")}
              value={holderName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setHolderName(e.target.value.toUpperCase())}
              disabled={disabled}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="number" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">
            Número do cartão
          </Label>
          <div className="relative group">
            <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-colors group-focus-within:text-primary" />
            <Input
              id="number"
              placeholder="0000 0000 0000 0000"
              className={cn(inputClasses, "w-full")}
              value={number}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNumber(formatCardNumber(e.target.value))}
              disabled={disabled}
              maxLength={19}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="expiry" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">
              Validade
            </Label>
            <div className="relative group">
              <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-colors group-focus-within:text-primary" />
              <Input
                id="expiry"
                placeholder="MM/AA"
                className={inputClasses}
                value={expiry}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setExpiry(formatExpiry(e.target.value))}
                disabled={disabled}
                maxLength={5}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ccv" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">
              CVV
            </Label>
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-colors group-focus-within:text-primary" />
              <Input
                id="ccv"
                placeholder="123"
                className={inputClasses}
                value={ccv}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCcv(e.target.value.replace(/\D/g, ""))}
                disabled={disabled}
                maxLength={4}
                required
              />
            </div>
          </div>
        </div>

        {(!initialCep || !initialAddressNumber) && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cep" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">
                CEP
              </Label>
              <div className="relative group">
                {buscandoCep ? (
                  <Loader2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary animate-spin" />
                ) : (
                  <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-colors group-focus-within:text-primary" />
                )}
                <Input
                  id="cep"
                  placeholder="00000-000"
                  className={inputClasses}
                  value={formatarCep(cep)}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const val = digitos(e.target.value);
                    setCep(val);
                    if (val.length === 8) void buscarCep(val);
                  }}
                  disabled={disabled}
                  maxLength={9}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="number-address" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">
                Número
              </Label>
              <div className="relative group">
                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-colors group-focus-within:text-primary" />
                <Input
                  id="number-address"
                  placeholder="123"
                  className={inputClasses}
                  value={addressNumber}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAddressNumber(e.target.value)}
                  disabled={disabled}
                  required
                />
              </div>
            </div>
          </div>
        )}

        {!initialPhone && (
          <div className="space-y-2">
            <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">
              Telefone
            </Label>
            <div className="relative group">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary transition-colors group-focus-within:text-primary" />
              <Input
                id="phone"
                placeholder="(00) 00000-0000"
                className={cn(inputClasses, "w-full")}
                value={mascararTelefone(phone)}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPhone(normalizarTelefoneEntrada(e.target.value))}
                disabled={disabled}
                required
              />
            </div>
          </div>
        )}
      </form>
    );
  }
));

CartaoForm.displayName = "CartaoForm";
