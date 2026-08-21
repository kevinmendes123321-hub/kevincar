import { useEffect, useState, type ReactNode } from "react";
import { Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Logo } from "@/components/logo";
import { MARCA, lerPreferencia, gravarPreferencia, removerPreferencia, linkSuporte } from "@/lib/marca";
import { PaginaVendas } from "@/components/marketing/pagina-vendas";
import { PwaInstallButton } from "@/components/pwa-install";
import { useAcesso } from "@/hooks/use-acesso";

export function AuthGate({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [mostrarLogin, setMostrarLogin] = useState(false);
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!session) {
    if (pathname === "/" && !mostrarLogin) {
      return <PaginaVendas aoEntrar={() => setMostrarLogin(true)} />;
    }
    return <LoginScreen />;
  }

  return <AssinaturaGate>{children}</AssinaturaGate>;
}

function AssinaturaGate({ children }: { children: ReactNode }) {
  const { contexto, isLoading } = useAcesso();
  const pathname = useRouterState({ select: (r) => r.location.pathname });

  if (isLoading || !contexto) return <>{children}</>;
  // A página "Meu plano" continua acessível mesmo bloqueado: é onde o cliente
  // contrata a assinatura para voltar a usar o sistema.
  if (contexto.bloqueado && pathname !== "/plano") {
    return <BloqueioScreen motivo={contexto.motivo_bloqueio} />;
  }

  const emTeste = Boolean(contexto.em_teste) && contexto.dias_teste !== null && contexto.dias_teste !== undefined;

  return (
    <>
      {emTeste && (
        <div className="fixed inset-x-0 top-0 z-50 bg-primary px-3 py-1.5 text-center text-xs font-semibold text-primary-foreground">
          Teste Premium —{" "}
          {contexto.dias_teste! <= 0
            ? "último dia"
            : `${contexto.dias_teste} ${contexto.dias_teste === 1 ? "dia restante" : "dias restantes"}`}
        </div>
      )}
      <div className={emTeste ? "pt-7" : ""}>{children}</div>
    </>
  );
}


function BloqueioScreen({ motivo }: { motivo?: string | null }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-sidebar px-4">
      <div className="w-full max-w-sm rounded-2xl bg-card p-6 text-center shadow-lg">
        <Logo variante="completa" className="mx-auto h-12 w-auto" />
        <h1 className="mt-4 text-lg font-bold text-foreground">
          {motivo ?? "Seu teste terminou"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Seus dados continuam guardados. Escolha um plano para voltar a usar o sistema agora
          mesmo.
        </p>
        <div className="mt-6 space-y-2">
          <Button asChild className="w-full">
            <Link to="/plano">Ver planos e assinar</Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <a
              href={linkSuporte(`Quero ativar minha assinatura ${MARCA.nome}.`)}
              target="_blank"
              rel="noreferrer"
            >
              Falar com o suporte
            </a>
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => void supabase.auth.signOut()}
          >
            Sair
          </Button>
        </div>
      </div>
    </div>
  );
}

function LoginScreen() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [lembrar, setLembrar] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    const salvo = lerPreferencia("email");
    if (salvo) setEmail(salvo);
  }, []);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setCarregando(true);
    setErro(null);
    if (lembrar) gravarPreferencia("email", email.trim());
    else removerPreferencia("email");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) setErro("E-mail ou senha inválidos.");
    setCarregando(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-sidebar px-4 py-8">
      <form
        onSubmit={entrar}
        className="w-full max-w-sm rounded-2xl bg-card p-6 shadow-lg"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo variante="completa" className="h-12 w-auto" />
          <h1 className="sr-only">{MARCA.nome}</h1>
          <p className="text-sm text-muted-foreground">{MARCA.slogan}</p>
        </div>

        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="Digite seu e-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="senha">Senha</Label>
            <div className="relative">
              <Input
                id="senha"
                type={verSenha ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setVerSenha((v) => !v)}
                className="absolute inset-y-0 right-2 flex items-center text-muted-foreground"
                aria-label={verSenha ? "Ocultar senha" : "Mostrar senha"}
              >
                {verSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <Checkbox
                checked={lembrar}
                onCheckedChange={(v) => setLembrar(v === true)}
              />
              Lembrar de mim
            </label>
            <Link to="/recuperar-senha" className="text-sm font-medium text-primary">
              Esqueceu sua senha?
            </Link>
          </div>

          {erro && <p className="text-sm font-medium text-destructive">{erro}</p>}
          <Button type="submit" className="w-full" disabled={carregando}>
            {carregando ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <LogIn className="h-4 w-4" /> Entrar
              </>
            )}
          </Button>

          <div className="flex items-center gap-3 pt-1">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">ou</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="text-center">
            <p className="text-sm text-muted-foreground">Ainda não tem uma conta?</p>
            <Button asChild variant="outline" className="mt-2 w-full border-primary text-primary">
              <Link to="/criar-conta">Criar minha conta</Link>
            </Button>
          </div>

          <div className="pt-2">
            <PwaInstallButton />
          </div>
        </div>
      </form>
    </div>
  );
}
