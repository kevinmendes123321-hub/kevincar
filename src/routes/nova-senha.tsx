import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { marcarConviteAceito } from "@/lib/convites.functions";

export const Route = createFileRoute("/nova-senha")({
  head: () => ({
    meta: [
      { title: "Nova senha | Gestor Pro" },
      {
        name: "description",
        content: "Defina uma nova senha para acessar o sistema de gestão Gestor Pro.",
      },
      { property: "og:title", content: "Nova senha | Gestor Pro" },
      {
        property: "og:description",
        content: "Conclua a redefinição de senha da sua conta Gestor Pro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NovaSenha,
});

function NovaSenha() {
  const router = useRouter();
  const aceitarConvite = useServerFn(marcarConviteAceito);
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [ver, setVer] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) return setErro("A senha precisa ter ao menos 6 caracteres.");
    if (senha !== confirmar) return setErro("As senhas não conferem.");
    setCarregando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    if (error) {
      setCarregando(false);
      setErro("Link expirado ou inválido. Peça um novo link de recuperação.");
      return;
    }
    try {
      await aceitarConvite();
    } catch {
      // convite pode não existir (recuperação de senha comum) — segue o fluxo
    }
    setCarregando(false);
    toast.success("Senha redefinida com sucesso.");
    await router.navigate({ to: "/" });
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-sidebar px-4">
      <form onSubmit={salvar} className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="flex-1 text-center text-base font-semibold text-foreground">Nova senha</h1>
          <span className="w-6" />
        </div>

        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="senha">Nova senha</Label>
            <div className="relative">
              <Input
                id="senha"
                type={ver ? "text" : "password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua nova senha"
                required
              />
              <button
                type="button"
                onClick={() => setVer((v) => !v)}
                className="absolute inset-y-0 right-2 flex items-center text-muted-foreground"
                aria-label="Mostrar senha"
              >
                {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmar">Confirmar nova senha</Label>
            <Input
              id="confirmar"
              type={ver ? "text" : "password"}
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              placeholder="Confirme sua nova senha"
              required
            />
          </div>
          {erro && <p className="text-sm font-medium text-destructive">{erro}</p>}
          <Button type="submit" className="w-full" disabled={carregando}>
            {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : "Redefinir senha"}
          </Button>
        </div>
      </form>
    </div>
  );
}
