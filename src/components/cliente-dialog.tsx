import { useEffect, useState } from "react";
import { Save } from "lucide-react";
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
      <DialogContent className="max-h-[90vh] w-[95vw] max-w-[95vw] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{cliente ? "Editar cliente" : "Novo cliente"}</DialogTitle>
          <DialogDescription>Preencha os dados do cliente e salve.</DialogDescription>
        </DialogHeader>

        {duplicado && (
          <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm">
            <p className="font-semibold">Já existe um cliente com esse telefone</p>
            <p className="text-muted-foreground">
              {duplicado.nome}
              {duplicado.cidade ? ` · ${duplicado.cidade}` : ""} · {duplicado.telefone}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onSaved?.(duplicado);
                  setDuplicado(null);
                }}
              >
                Usar o existente
              </Button>
              <Button size="sm" variant="outline" onClick={() => void salvar(true)}>
                Cadastrar mesmo assim
              </Button>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="cd-nome">Nome</Label>
            <Input
              id="cd-nome"
              value={form.nome}
              maxLength={120}
              className="text-base"
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Nome do cliente"
            />
          </div>
          <div>
            <Label htmlFor="cd-telefone">Telefone</Label>
            <Input
              id="cd-telefone"
              value={mascararTelefone(form.telefone)}
              inputMode="tel"
              className="text-base"
              maxLength={16}
              onChange={(e) => {
                setDuplicado(null);
                setForm({ ...form, telefone: normalizarTelefoneEntrada(e.target.value) });
              }}
              placeholder="(00) 00000-0000"
            />
          </div>
          <div>
            <Label htmlFor="cd-cidade">Cidade</Label>
            <Input
              id="cd-cidade"
              value={form.cidade}
              maxLength={80}
              onChange={(e) => setForm({ ...form, cidade: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="cd-email">E-mail</Label>
            <Input
              id="cd-email"
              type="email"
              value={form.email}
              maxLength={160}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="cd-obs">Observações</Label>
            <Textarea
              id="cd-obs"
              value={form.observacoes}
              maxLength={500}
              onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
            />
          </div>
        </div>

        <DialogFooter className="p-6 pt-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={() => void salvar()} disabled={salvando}>
            <Save /> {salvando ? "Salvando..." : "Salvar cliente"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
