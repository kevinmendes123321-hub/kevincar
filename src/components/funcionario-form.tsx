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
      <DialogContent className="max-h-[95vh] w-[95vw] max-w-[95vw] overflow-hidden flex flex-col p-0 sm:max-w-2xl rounded-[18px] border-primary/20 bg-card shadow-2xl">
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserCog className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-xl font-bold flex items-center gap-2 pr-4">
                {editando ? `Editar ${singular.toLowerCase()}` : `Novo ${singular.toLowerCase()}`}
              </DialogTitle>
              <p className="text-xs font-medium text-success uppercase tracking-wider">
                Equipe Profissional
              </p>
            </div>
          </div>
          <DialogDescription className="mt-4 flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs leading-relaxed">
            <Info className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Função profissional e acesso ao sistema são coisas diferentes. O acesso permite que o membro logue no Gestor Pro.
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6 scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
          <div className="grid gap-6">
            <div className="space-y-1.5">
              <Label htmlFor="func-nome" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Nome completo</Label>
              <Input
                id="func-nome"
                value={form.nome}
                className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                onChange={(e) => setForm({ ...form, nome: e.target.value })}
                placeholder="Nome do funcionário"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="func-funcao" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Função profissional</Label>
              <Input
                id="func-funcao"
                list="funcoes-sugeridas"
                value={form.funcao}
                className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                onChange={(e) => setForm({ ...form, funcao: e.target.value })}
                placeholder={funcoes[0] ?? "Técnico"}
              />
              <datalist id="funcoes-sugeridas">
                {funcoes.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="func-tel" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Telefone</Label>
                <Input
                  id="func-tel"
                  value={mascararTelefone(form.telefone)}
                  inputMode="tel"
                  maxLength={16}
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  onChange={(e) =>
                    setForm({ ...form, telefone: normalizarTelefoneEntrada(e.target.value) })
                  }
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="func-email" className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">E-mail</Label>
                <Input
                  id="func-email"
                  type="email"
                  value={form.email}
                  className="text-base rounded-xl bg-muted/30 border-primary/10 h-11"
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="exemplo@email.com"
                />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-primary/10 bg-primary/5 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <Label className="text-sm font-bold">Acesso ao sistema</Label>
                  <p className="text-[10px] text-muted-foreground max-w-[200px]">
                    {form.comAcesso
                      ? "Funcionário vinculado a um login membro da oficina."
                      : "Funcionário só aparece como responsável em OS."}
                  </p>
                </div>
                <Switch
                  checked={form.comAcesso}
                  onCheckedChange={(v) => setForm({ ...form, comAcesso: v, user_id: v ? form.user_id : null })}
                />
              </div>

              {form.comAcesso && (
                <div className="space-y-2 pt-2 border-t border-primary/10">
                  <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Vincular login</Label>
                  <Select
                    value={form.user_id ?? ""}
                    onValueChange={(v) => setForm({ ...form, user_id: v })}
                  >
                    <SelectTrigger className="rounded-xl bg-muted/30 border-primary/10 h-11">
                      <SelectValue placeholder="Selecione um membro" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      {disponiveis.map((m) => (
                        <SelectItem key={m.user_id} value={m.user_id}>
                          {m.email ?? m.user_id.slice(0, 8)} — {rotuloPapel(m.role)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {disponiveis.length === 0 && (
                    <p className="text-[10px] text-muted-foreground px-1 italic">
                      Não há logins disponíveis para vincular no momento.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-muted/10">
              <div className="space-y-0.5">
                <Label className="text-sm font-bold">Cadastro ativo</Label>
                <p className="text-[10px] text-muted-foreground">Inativo oculta o técnico de novas seleções.</p>
              </div>
              <Switch
                checked={form.ativo}
                onCheckedChange={(v) => setForm({ ...form, ativo: v })}
              />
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
            disabled={salvando || !form.nome.trim() || (form.comAcesso && !form.user_id)}
            onClick={() => onSalvar(form)}
            className="rounded-xl bg-success text-success-foreground hover:bg-success/90 shadow-lg shadow-success/20 font-bold px-8"
          >
            {salvando ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>

      </DialogContent>
    </Dialog>
  );
}
