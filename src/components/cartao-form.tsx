import { useState, useImperativeHandle, forwardRef } from "react";
import { CreditCard, User, Calendar, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type CartaoData = {
  holderName: string;
  number: string;
  expiryMonth: string;
  expiryYear: string;
  ccv: string;
};

interface CartaoFormProps {
  onSubmit: (data: CartaoData) => void;
  disabled?: boolean;
}

export const CartaoForm = forwardRef<{ submit: () => void }, CartaoFormProps>(
  ({ onSubmit, disabled }, ref) => {
    const [holderName, setHolderName] = useState("");
    const [number, setNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [ccv, setCcv] = useState("");

    const formatCardNumber = (value: string) => {
      const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "");
      const matches = v.match(/\d{4,16}/g);
      const match = (matches && matches[0]) || "";
      const parts = [];

      for (let i = 0, len = match.length; i < len; i += 4) {
        parts.push(match.substring(i, i + 4));
      }

      if (parts.length) {
        return parts.join(" ");
      } else {
        return value;
      }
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
      });
    };

    useImperativeHandle(ref, () => ({
      submit: () => handleFormSubmit(),
    }));

    return (
      <form onSubmit={handleFormSubmit} className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
        <div className="space-y-2">
          <Label htmlFor="holderName">Nome impresso no cartão</Label>
          <div className="relative">
            <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="holderName"
              placeholder="Ex: JOAO A SILVA"
              className="pl-10"
              value={holderName}
              onChange={(e) => setHolderName(e.target.value.toUpperCase())}
              disabled={disabled}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="number">Número do cartão</Label>
          <div className="relative">
            <CreditCard className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="number"
              placeholder="0000 0000 0000 0000"
              className="pl-10"
              value={number}
              onChange={(e) => setNumber(formatCardNumber(e.target.value))}
              disabled={disabled}
              maxLength={19}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="expiry">Validade (MM/AA)</Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="expiry"
                placeholder="MM/AA"
                className="pl-10"
                value={expiry}
                onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                disabled={disabled}
                maxLength={5}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="ccv">CVV</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                id="ccv"
                placeholder="123"
                className="pl-10"
                value={ccv}
                onChange={(e) => setCcv(e.target.value.replace(/\D/g, ""))}
                disabled={disabled}
                maxLength={4}
                required
              />
            </div>
          </div>
        </div>
      </form>
    );
  }
);

CartaoForm.displayName = "CartaoForm";
