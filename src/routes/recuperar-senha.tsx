import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/recuperar-senha")({
  head: () => ({
    meta: [
      { title: "Recuperar senha | Gestor Pro" },
      {
        name: "description",
        content: "Receba por e-mail o link para redefinir a senha da sua conta Gestor Pro.",
      },
      { property: "og:title", content: "Recuperar senha | Gestor Pro" },
      {
        property: "og:description",
        content: "Redefina a senha de acesso ao sistema de gestão Gestor Pro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecuperarSenha,
});

function RecuperarSenha() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    setErro(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/nova-senha`,
    });
    if (error) setErro("Não foi possível enviar o link. Tente novamente.");
    else setEnviado(true);
    setCarregando(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-sidebar px-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <h1 className="flex-1 text-center text-base font-semibold text-foreground">
            {enviado ? "Verifique seu e-mail" : "Recuperar senha"}
          </h1>
          <span className="w-6" />
        </div>

        {enviado ? (
          <div className="mt-8 flex flex-col items-center gap-4 text-center">
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
              <Mail className="h-8 w-8 text-primary" />
            </span>
            <p className="text-sm text-muted-foreground">
              Enviamos um link para
              <br />
              <span className="font-semibold text-foreground">{email}</span>
            </p>
            <p className="text-xs text-muted-foreground">
              Verifique sua caixa de entrada e spam.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/">Voltar para o login</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={enviar} className="mt-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              Digite seu e-mail para receber o link de redefinição de senha.
            </p>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Digite seu e-mail"
                required
              />
            </div>
            {erro && <p className="text-sm font-medium text-destructive">{erro}</p>}
            <Button type="submit" className="w-full" disabled={carregando}>
              {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : "Enviar link"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
