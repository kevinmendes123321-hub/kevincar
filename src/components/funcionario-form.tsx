import { useEffect, useState } from "react";
import { Save, UserCog, TriangleAlert, Info } from "lucide-react";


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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { rotuloPapel } from "@/lib/equipe";
import { mascararTelefone, normalizarTelefoneEntrada } from "@/lib/telefone";
import type { MembroOrg } from "@/lib/equipe.functions";

export type FuncionarioRow = {
  id: string;
  nome: string;
  funcao: string | null;
  telefone: string | null;
  email: string | null;
  ativo: boolean;
  user_id: string | null;
  created_at: string;
};

export type FuncionarioForm = {
  nome: string;
  funcao: string;
  telefone: string;
  email: string;
  ativo: boolean;
  comAcesso: boolean;
  user_id: string | null;
};

export const funcionarioVazio: FuncionarioForm = {
  nome: "",
  funcao: "",
  telefone: "",
  email: "",
  ativo: true,
  comAcesso: false,
  user_id: null,
};

type Props = {
  aberto: boolean;
  onOpenChange: (v: boolean) => void;
  editando: FuncionarioRow | null;
  funcoes: string[];
  singular: string;
  membros: MembroOrg[];
  membrosJaVinculados: string[];
  salvando: boolean;
  onSalvar: (dados: FuncionarioForm) => void;
};

export function FuncionarioFormDialog({
  aberto,
  onOpenChange,
  editando,
  funcoes,
  singular,
  membros,
  membrosJaVinculados,
  salvando,
  onSalvar,
}: Props) {
  const [form, setForm] = useState<FuncionarioForm>(funcionarioVazio);

  useEffect(() => {
    if (!aberto) return;
    if (editando) {
      setForm({
        nome: editando.nome,
        funcao: editando.funcao ?? "",
        telefone: editando.telefone ?? "",
        email: editando.email ?? "",
        ativo: editando.ativo,
        comAcesso: Boolean(editando.user_id),
        user_id: editando.user_id,
      });
    } else {
      setForm(funcionarioVazio);
    }
  }, [aberto, editando]);

  const disponiveis = membros.filter(
    (m) => m.user_id === editando?.user_id || !membrosJaVinculados.includes(m.user_id),
  );

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editando ? `Editar ${singular.toLowerCase()}` : `Novo ${singular.toLowerCase()}`}</DialogTitle>
          <DialogDescription>
            Função profissional e acesso ao sistema são coisas diferentes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="func-nome">Nome</Label>
            <Input
              id="func-nome"
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Nome do funcionário"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="func-funcao">Função profissional</Label>
            <Input
              id="func-funcao"
              list="funcoes-sugeridas"
              value={form.funcao}
              onChange={(e) => setForm({ ...form, funcao: e.target.value })}
              placeholder={funcoes[0] ?? "Técnico"}
            />
            <datalist id="funcoes-sugeridas">
              {funcoes.map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="func-tel">Telefone</Label>
              <Input
                id="func-tel"
                value={mascararTelefone(form.telefone)}
                inputMode="tel"
                maxLength={16}
                onChange={(e) =>
                  setForm({ ...form, telefone: normalizarTelefoneEntrada(e.target.value) })
                }
                placeholder="(00) 00000-0000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="func-email">E-mail</Label>
              <Input
                id="func-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="opcional"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Acesso ao sistema</p>
                <p className="text-xs text-muted-foreground">
                  {form.comAcesso
                    ? "Funcionário com acesso: vincule um login que já é membro desta oficina."
                    : "Funcionário sem acesso: só trabalha e pode ser responsável por OS."}
                </p>
              </div>
              <Switch
                checked={form.comAcesso}
                onCheckedChange={(v) => setForm({ ...form, comAcesso: v, user_id: v ? form.user_id : null })}
              />
            </div>

            {form.comAcesso && (
              <div className="space-y-2">
                <Label>Login desta oficina</Label>
                <Select
                  value={form.user_id ?? ""}
                  onValueChange={(v) => setForm({ ...form, user_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um membro" />
                  </SelectTrigger>
                  <SelectContent>
                    {disponiveis.map((m) => (
                      <SelectItem key={m.user_id} value={m.user_id}>
                        {m.email ?? m.user_id.slice(0, 8)} — {rotuloPapel(m.role)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {disponiveis.length === 0 && (
                  <p className="text-xs text-muted-foreground">
                    Não há login disponível para vincular. O convite de novos usuários ainda não
                    está disponível — cadastre o funcionário sem acesso por enquanto.
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <p className="text-sm font-medium">Ativo</p>
              <p className="text-xs text-muted-foreground">
                Inativo não aparece em novas OS, mas continua no histórico.
              </p>
            </div>
            <Switch
              checked={form.ativo}
              onCheckedChange={(v) => setForm({ ...form, ativo: v })}
            />
          </div>
        </div>

        <DialogFooter className="p-6 pt-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={salvando || !form.nome.trim() || (form.comAcesso && !form.user_id)}
            onClick={() => onSalvar(form)}
          >
            {salvando ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
