import { useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Eye, EyeOff, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";

import logoAsset from "@/assets/kevincar.png.asset.json";
import { Button } from "@/components/ui/button";
import { CNPJ_INVALIDO, somenteDigitos } from "@/lib/cnpj";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { registrarOficina } from "@/lib/onboarding.functions";
import { DIAS_TESTE, SEGMENTOS } from "@/lib/onboarding.server";

export const Route = createFileRoute("/criar-conta")({
  head: () => ({
    meta: [
      { title: "Criar conta | Kevin Car" },
      {
        name: "description",
        content: `Crie a conta da sua oficina e teste o sistema Kevin Car grátis por ${DIAS_TESTE} dias.`,
      },
      { property: "og:title", content: "Criar conta | Kevin Car" },
      {
        property: "og:description",
        content: "Cadastre sua oficina e comece o teste grátis do sistema Kevin Car.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CriarConta,
});

function CriarConta() {
  const router = useRouter();
  const criar = useServerFn(registrarOficina);
  const [etapa, setEtapa] = useState(1);
  const [verSenha, setVerSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [form, setForm] = useState({
    nome: "",
    email: "",
    senha: "",
    confirmar: "",
    empresa: "",
    cnpj: "",
    telefone: "",
    segmento: "",
    segmento_outro: "",
  });

  const set = (campo: keyof typeof form, valor: string) =>
    setForm((f) => ({ ...f, [campo]: valor }));

  function avancar1(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (form.senha.length < 6) return setErro("A senha precisa ter ao menos 6 caracteres.");
    if (form.senha !== form.confirmar) return setErro("As senhas não conferem.");
    setEtapa(2);
  }

  function avancar2(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (form.empresa.trim().length < 2) return setErro("Informe o nome da empresa.");
    setEtapa(3);
  }

  async function finalizar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!form.segmento) return setErro("Selecione o segmento da empresa.");
    const cnpjDigitos = somenteDigitos(form.cnpj);
    if (cnpjDigitos && cnpjDigitos.length !== 14) return setErro(CNPJ_INVALIDO);
    setEnviando(true);
    try {
      await criar({
        data: {
          nome: form.nome.trim(),
          email: form.email.trim(),
          senha: form.senha,
          empresa: form.empresa.trim(),
          cnpj: cnpjDigitos || null,
          telefone: form.telefone.trim() || null,
          segmento: form.segmento,
          segmento_outro: form.segmento_outro.trim() || null,
        },
      });
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.senha,
      });
      if (error) throw new Error("Conta criada. Faça o login para entrar.");
      toast.success(`Conta criada! Teste grátis de ${DIAS_TESTE} dias liberado.`);
      await router.navigate({ to: "/" });
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível criar a conta.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-sidebar px-4 py-8">
      <div className="w-full max-w-sm space-y-4">
        <div className="rounded-2xl bg-card p-6 shadow-lg">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => (etapa === 1 ? router.navigate({ to: "/" }) : setEtapa(etapa - 1))}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h1 className="flex-1 text-center text-base font-semibold text-foreground">
              {etapa === 1 ? "Criar conta" : etapa === 2 ? "Sobre sua empresa" : "Segmento da empresa"}
            </h1>
            <img src={logoAsset.url} alt="Kevin Car" className="h-7 w-7 rounded-md object-cover" />
          </div>

          {etapa === 1 && (
            <form onSubmit={avancar1} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome completo</Label>
                <Input
                  id="nome"
                  value={form.nome}
                  onChange={(e) => set("nome", e.target.value)}
                  placeholder="Digite seu nome"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="Digite seu e-mail"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="senha">Senha</Label>
                <div className="relative">
                  <Input
                    id="senha"
                    type={verSenha ? "text" : "password"}
                    value={form.senha}
                    onChange={(e) => set("senha", e.target.value)}
                    placeholder="Crie uma senha"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setVerSenha((v) => !v)}
                    className="absolute inset-y-0 right-2 flex items-center text-muted-foreground"
                    aria-label="Mostrar senha"
                  >
                    {verSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmar">Confirmar senha</Label>
                <Input
                  id="confirmar"
                  type={verSenha ? "text" : "password"}
                  value={form.confirmar}
                  onChange={(e) => set("confirmar", e.target.value)}
                  placeholder="Confirme sua senha"
                  required
                />
              </div>
              {erro && <p className="text-sm font-medium text-destructive">{erro}</p>}
              <Button type="submit" className="w-full">
                Continuar
              </Button>
            </form>
          )}

          {etapa === 2 && (
            <form onSubmit={avancar2} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="empresa">Nome da empresa</Label>
                <Input
                  id="empresa"
                  value={form.empresa}
                  onChange={(e) => set("empresa", e.target.value)}
                  placeholder="Digite o nome da empresa"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cnpj">CNPJ (opcional)</Label>
                <Input
                  id="cnpj"
                  value={form.cnpj}
                  onChange={(e) => set("cnpj", e.target.value)}
                  placeholder="00.000.000/0000-00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="telefone">Telefone</Label>
                <Input
                  id="telefone"
                  value={form.telefone}
                  onChange={(e) => set("telefone", e.target.value)}
                  placeholder="(00) 00000-0000"
                />
              </div>
              {erro && <p className="text-sm font-medium text-destructive">{erro}</p>}
              <Button type="submit" className="w-full">
                Continuar
              </Button>
            </form>
          )}

          {etapa === 3 && (
            <form onSubmit={finalizar} className="mt-6 space-y-4">
              <p className="text-sm text-muted-foreground">
                Selecione o segmento que melhor descreve seu negócio.
              </p>
              <div className="space-y-2">
                <Label>Segmento</Label>
                <Select value={form.segmento} onValueChange={(v) => set("segmento", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o segmento" />
                  </SelectTrigger>
                  <SelectContent>
                    {SEGMENTOS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="outro">Outro segmento (opcional)</Label>
                <Input
                  id="outro"
                  value={form.segmento_outro}
                  onChange={(e) => set("segmento_outro", e.target.value)}
                  placeholder="Digite o segmento"
                />
              </div>
              {erro && <p className="text-sm font-medium text-destructive">{erro}</p>}
              <Button type="submit" className="w-full" disabled={enviando}>
                {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : "Criar conta"}
              </Button>
            </form>
          )}
        </div>

        <div className="flex gap-3 rounded-xl bg-card/10 p-4 text-sidebar-foreground">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="text-xs leading-relaxed">
            <p className="font-semibold">O segmento não limita as funcionalidades.</p>
            <p className="opacity-80">
              Você poderá cadastrar seus próprios serviços, clientes, veículos e muito mais. Teste
              grátis por {DIAS_TESTE} dias.
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-sidebar-foreground/70">
          Já tem conta?{" "}
          <Link to="/" className="font-semibold text-primary">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
