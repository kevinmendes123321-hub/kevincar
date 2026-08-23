import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, Eye, EyeOff, Loader2, ArrowRight, Lock } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { redefinirSenha } from "@/lib/senha.functions";
import { RequisitosSenha } from "@/components/requisitos-senha";
import { erroSenha, SENHAS_DIFERENTES } from "@/lib/senha-forte";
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
  const trocarSenha = useServerFn(redefinirSenha);
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [ver, setVer] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    const problemaSenha = erroSenha(senha);
    if (problemaSenha) return setErro(problemaSenha);
    if (senha !== confirmar) return setErro(SENHAS_DIFERENTES);
    setCarregando(true);
    try {
      await trocarSenha({ data: { senha, confirmar } });
    } catch (err) {
      setCarregando(false);
      setErro(
        err instanceof Error && err.message
          ? err.message
          : "Link expirado ou inválido. Peça um novo link de recuperação.",
      );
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
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="relative w-full max-w-[420px]">
        {/* Glow Verde sutil */}
        <div className="absolute -inset-1 rounded-[24px] bg-primary/5 blur-xl" />

        <form
          onSubmit={salvar}
          className="relative w-full overflow-hidden rounded-[24px] border border-primary/10 bg-card/80 p-8 shadow-2xl backdrop-blur-xl sm:p-10"
        >
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="rounded-full bg-slate-800/50 p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-all"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="flex-1 text-center text-lg font-bold text-white">Nova senha</h1>
            <div className="w-9" />
          </div>

          <div className="mt-8 flex flex-col items-center text-center">
            <Logo variante="completa-escura" className="mb-8 h-10 w-auto" />
            <p className="mb-8 text-sm text-slate-400">
              Crie uma senha forte e segura para proteger sua conta.
            </p>

            <div className="w-full space-y-5 text-left">
              {/* Nova Senha */}
              <div className="space-y-2">
                <Label htmlFor="senha" className="text-xs font-semibold uppercase tracking-wider text-slate-400 ml-1">
                  Nova senha
                </Label>
                <div className="relative group">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-primary">
                    <Lock className="h-5 w-5" />
                  </div>
                  <Input
                    id="senha"
                    type={ver ? "text" : "password"}
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="h-12 w-full border-border bg-muted/50 pl-11 pr-11 text-foreground transition-all focus:border-primary/50 focus:ring-1 focus:ring-primary/20"

                    required
                  />
                  <button
                    type="button"
                    onClick={() => setVer((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    aria-label="Mostrar senha"
                  >
                    {ver ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {/* Confirmar Senha */}
              <div className="space-y-2">
                <Label htmlFor="confirmar" className="text-xs font-semibold uppercase tracking-wider text-slate-400 ml-1">
                  Confirmar senha
                </Label>
                <div className="relative group">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-primary">
                    <Lock className="h-5 w-5" />
                  </div>
                  <Input
                    id="confirmar"
                    type={ver ? "text" : "password"}
                    value={confirmar}
                    onChange={(e) => setConfirmar(e.target.value)}
                    placeholder="Repita a nova senha"
                    className="h-12 w-full border-border bg-muted/50 pl-11 pr-11 text-foreground transition-all focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
                    required
                  />
                </div>
                <RequisitosSenha senha={senha} confirmar={confirmar} className="ml-1 pt-1" />
              </div>

              {erro && (
                <div className="rounded-lg bg-destructive/10 p-3 text-sm font-medium text-destructive">
                  {erro}
                </div>
              )}

              <Button 
                type="submit" 
                className="h-12 w-full rounded-xl bg-gradient-to-r from-primary to-primary/80 font-bold text-white shadow-lg shadow-primary/20 transition-all hover:scale-[1.01] hover:from-primary/90 hover:to-primary/70 active:scale-[0.98]" 
                disabled={carregando}
              >
                {carregando ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    Redefinir senha <ArrowRight className="ml-2 h-5 w-5" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
