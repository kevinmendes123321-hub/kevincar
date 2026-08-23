import { useEffect, useState } from "react";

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
import { PAPEIS_CONVITE } from "@/lib/equipe";

export type DarAcessoDados = {
  email: string;
  role: string;
  funcionario_id: string | null;
  nome: string | null;
  funcao: string | null;
};

type Props = {
  aberto: boolean;
  onOpenChange: (v: boolean) => void;
  /** funcionário que já existe e vai ganhar login; null = novo funcionário com acesso */
  funcionario: { id: string; nome: string; email: string | null; funcao: string | null } | null;
  funcoes: string[];
  enviando: boolean;
  limite: number;
  ocupacao: number;
  onEnviar: (dados: DarAcessoDados) => void;
};

export function DarAcessoDialog({
  aberto,
  onOpenChange,
  funcionario,
  funcoes,
  enviando,
  limite,
  ocupacao,
  onEnviar,
}: Props) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [nome, setNome] = useState("");
  const [funcao, setFuncao] = useState("");

  useEffect(() => {
    if (!aberto) return;
    setEmail(funcionario?.email ?? "");
    setRole("staff");
    setNome(funcionario?.nome ?? "");
    setFuncao(funcionario?.funcao ?? "");
  }, [aberto, funcionario]);

  const semVaga = ocupacao >= limite;

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {funcionario ? `Dar acesso a ${funcionario.nome}` : "Novo funcionário com acesso"}
          </DialogTitle>
          <DialogDescription>
            Enviamos um convite por e-mail. O funcionário define a própria senha — você nunca
            precisa saber a senha dele.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!funcionario && (
            <div className="space-y-2">
              <Label htmlFor="acesso-nome">Nome</Label>
              <Input
                id="acesso-nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Nome do funcionário"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="acesso-email">E-mail do convite</Label>
            <Input
              id="acesso-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="funcionario@email.com"
            />
          </div>

          {!funcionario && (
            <div className="space-y-2">
              <Label htmlFor="acesso-funcao">Função profissional</Label>
              <Input
                id="acesso-funcao"
                list="funcoes-acesso"
                value={funcao}
                onChange={(e) => setFuncao(e.target.value)}
                placeholder={funcoes[0] ?? "Técnico"}
              />
              <datalist id="funcoes-acesso">
                {funcoes.map((f) => (
                  <option key={f} value={f} />
                ))}
              </datalist>
            </div>
          )}

          <div className="space-y-2">
            <Label>Papel de acesso</Label>
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(PAPEIS_CONVITE).map(([valor, rotulo]) => (
                  <SelectItem key={valor} value={valor}>
                    {rotulo}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              O papel de dono não pode ser concedido por convite.
            </p>
          </div>

          <p className="text-xs text-muted-foreground">
            {ocupacao} de {limite} acessos em uso no plano atual (o proprietário conta; convites
            pendentes ocupam vaga).
          </p>
          {semVaga && (
            <p className="text-xs font-medium text-destructive">
              Limite de acessos atingido. Remova um acesso ou faça upgrade do plano.
            </p>
          )}
        </div>

        <DialogFooter className="p-6 pt-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            disabled={enviando || semVaga || !email.trim() || (!funcionario && !nome.trim())}
            onClick={() =>
              onEnviar({
                email: email.trim(),
                role,
                funcionario_id: funcionario?.id ?? null,
                nome: funcionario ? null : nome.trim(),
                funcao: funcionario ? null : funcao.trim(),
              })
            }
          >
            {enviando ? "Enviando..." : "Enviar convite"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
