import { useEffect, useState } from "react";
import { Save, User, TriangleAlert, Info } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  TELEFONE_INVALIDO,
  mascararTelefone,
  normalizarTelefoneEntrada,
  telefoneValido,
} from "@/lib/telefone";

export type ClienteBasico = {
  id: string;
  nome: string;
  telefone: string | null;
  email: string | null;
  cidade: string | null;
  observacoes: string | null;
};

type Form = {
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  observacoes: string;
};

const formVazio: Form = { nome: "", telefone: "", email: "", cidade: "", observacoes: "" };

export const somenteDigitos = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "");

export function ClienteDialog({
  open,
  onOpenChange,
  cliente,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cliente?: ClienteBasico | null;
  onSaved?: (cliente: ClienteBasico) => void;
}) {
  const [form, setForm] = useState<Form>(formVazio);
  const [salvando, setSalvando] = useState(false);
  const [duplicado, setDuplicado] = useState<ClienteBasico | null>(null);

  useEffect(() => {
    if (!open) return;
    setDuplicado(null);
    setForm(
      cliente
        ? {
            nome: cliente.nome,
            telefone: cliente.telefone ?? "",
            email: cliente.email ?? "",
            cidade: cliente.cidade ?? "",
            observacoes: cliente.observacoes ?? "",
          }
        : formVazio,
    );
  }, [open, cliente]);

  async function salvar(ignorarDuplicado = false) {
    const nome = form.nome.trim();
    if (!nome) {
      toast.error("Informe o nome do cliente.");
      return;
    }

    const telefoneDigitos = normalizarTelefoneEntrada(form.telefone);
    if (telefoneDigitos && !telefoneValido(telefoneDigitos)) {
      toast.error(TELEFONE_INVALIDO);
      return;
    }

    // Alerta de duplicidade apenas por telefone — nomes iguais nunca bloqueiam.
    if (!ignorarDuplicado && telefoneDigitos.length >= 8) {
      const { data: possiveis } = await supabase
        .from("clientes")
        .select("id, nome, telefone, email, cidade, observacoes")
        .not("telefone", "is", null);
      const achado = (possiveis ?? []).find(
        (c) => c.id !== cliente?.id && somenteDigitos(c.telefone) === telefoneDigitos,
      );
      if (achado) {
        setDuplicado(achado as ClienteBasico);
        return;
      }
    }

    setSalvando(true);
    const payload = {
      nome: nome.slice(0, 120),
      telefone: telefoneDigitos || null,
      email: form.email.trim().slice(0, 160) || null,
      cidade: form.cidade.trim().slice(0, 80) || null,
      observacoes: form.observacoes.trim().slice(0, 500) || null,
    };

    const { data, error } = cliente
      ? await supabase
          .from("clientes")
          .update(payload)
          .eq("id", cliente.id)
          .select("id, nome, telefone, email, cidade, observacoes")
          .single()
      : await supabase
          .from("clientes")
          .insert(payload)
          .select("id, nome, telefone, email, cidade, observacoes")
          .single();

    setSalvando(false);

    if (error || !data) {
      toast.error("Não foi possível salvar o cliente.");
      return;
    }
    toast.success(cliente ? "Cliente atualizado." : "Cliente cadastrado.");
    setDuplicado(null);
    onOpenChange(false);
    onSaved?.(data as ClienteBasico);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[95vw] max-w-[95vw] overflow-hidden flex flex-col p-0 sm:max-w-2xl rounded-[18px] border-primary/20 bg-card shadow-2xl">
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <User className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-xl font-bold flex items-center gap-2 pr-4">
                {cliente ? "Editar cliente" : "Novo cliente"}
              </DialogTitle>
              <p className="text-xs font-medium text-success uppercase tracking-wider">
                Dados do cliente
              </p>
            </div>
          </div>
          <DialogDescription className="mt-4 flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed">
            <Info className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Preencha os dados básicos de contato e localização. O histórico será vinculado a este cadastro.
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
          <div className="grid gap-6">
            {duplicado && (
              <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm animate-in fade-in slide-in-from-top-1">
                <div className="flex items-center gap-2 font-semibold text-warning-foreground">
                  <TriangleAlert className="h-4 w-4" />
                  Já existe um cliente com esse telefone
                </div>
                <p className="text-muted-foreground mt-1 pl-6">
                  {duplicado.nome}
                  {duplicado.cidade ? ` · ${duplicado.cidade}` : ""} · {duplicado.telefone}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 pl-6">
                  <Button
                    size="sm"
                    className="rounded-lg h-8 text-xs"
                    onClick={() => {
                      onOpenChange(false);
                      onSaved?.(duplicado);
                      setDuplicado(null);
                    }}
                  >
                    Usar o existente
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="rounded-lg h-8 text-xs"
                    onClick={() => void salvar(true)}
                  >
                    Cadastrar mesmo assim
                  </Button>
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="cd-nome" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Nome</Label>
                <Input
                  id="cd-nome"
                  value={form.nome}
                  maxLength={120}
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Nome completo do cliente"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cd-telefone" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Telefone</Label>
                <Input
                  id="cd-telefone"
                  value={mascararTelefone(form.telefone)}
                  inputMode="tel"
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  maxLength={16}
                  onChange={(e) => {
                    setDuplicado(null);
                    setForm({ ...form, telefone: normalizarTelefoneEntrada(e.target.value) });
                  }}
                  placeholder="(00) 00000-0000"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cd-cidade" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Cidade</Label>
                <Input
                  id="cd-cidade"
                  value={form.cidade}
                  maxLength={80}
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                  placeholder="Ex: São Paulo"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="cd-email" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">E-mail</Label>
                <Input
                  id="cd-email"
                  type="email"
                  value={form.email}
                  maxLength={160}
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="cliente@email.com"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5 rounded-xl border border-border bg-muted/10 p-4 shadow-inner dark:bg-muted/20">
                <Label htmlFor="cd-obs" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Observações (opcional)</Label>
                <Textarea
                  id="cd-obs"
                  value={form.observacoes}
                  maxLength={500}
                  rows={3}
                  className="resize-none border-border bg-card rounded-xl text-base"
                  onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                  placeholder="Detalhes adicionais sobre o cliente..."
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="sticky bottom-0 bg-card p-6 pt-2 border-t mt-auto flex items-center justify-between gap-3 sm:justify-end">
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            className="rounded-xl border-primary/20 hover:bg-primary/5 font-bold"
          >
            Cancelar
          </Button>
          <Button 
            onClick={() => void salvar()} 
            disabled={salvando}
            className="rounded-xl bg-success text-success-foreground hover:bg-success/90 shadow-lg shadow-success/20 font-bold px-8"
          >
            {salvando ? "Salvando..." : "Salvar cliente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
