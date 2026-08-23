import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Eye, EyeOff, Info, Loader2, ArrowRight, Mail, User, Lock, Building2, Phone, Briefcase } from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { CNPJ_INVALIDO, somenteDigitos } from "@/lib/cnpj";
import { CPF_INVALIDO, cpfValido, mascararCnpj, mascararCpf } from "@/lib/cpf";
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
import {
  registrarOficina,
  verificarDocumento,
  verificarEmailNoAvanco,
} from "@/lib/onboarding.functions";
import { DIAS_TESTE, SEGMENTOS } from "@/lib/onboarding.server";

export const Route = createFileRoute("/criar-conta")({
  head: () => ({
    meta: [
      { title: "Criar conta | Gestor Pro" },
      {
        name: "description",
        content: `Crie a conta da sua oficina e teste o sistema Gestor Pro grátis por ${DIAS_TESTE} dias.`,
      },
      { property: "og:title", content: "Criar conta | Gestor Pro" },
      {
        property: "og:description",
        content: "Cadastre sua oficina e comece o teste grátis do sistema Gestor Pro.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CriarConta,
});

const EMAIL_DUPLICADO =
  "Este e-mail já possui uma conta. Entre na sua conta ou use 'Esqueci minha senha'.";
const CNPJ_DUPLICADO_MSG = "Este CNPJ já está cadastrado.";
const CPF_DUPLICADO_MSG = "Este CPF já está cadastrado.";

function idSessao() {
  if (typeof window === "undefined") return "servidor-render";
  const chave = "kc_sessao_verificacao";
  let id = sessionStorage.getItem(chave);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(chave, id);
  }
  return id;
}

type DocTipo = "cpf" | "cnpj" | "nenhum";

function CriarConta() {
  const router = useRouter();
  const criar = useServerFn(registrarOficina);
  const checarDoc = useServerFn(verificarDocumento);
  const checarEmail = useServerFn(verificarEmailNoAvanco);

  const [etapa, setEtapa] = useState(1);
  const [verSenha, setVerSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [checandoEmail, setChecandoEmail] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [erroEmail, setErroEmail] = useState<string | null>(null);
  const [erroDoc, setErroDoc] = useState<string | null>(null);
  const [checandoDoc, setChecandoDoc] = useState(false);

  const [docTipo, setDocTipo] = useState<DocTipo>("nenhum");
  const [form, setForm] = useState({
    nome: "",
    email: "",
    senha: "",
    confirmar: "",
    empresa: "",
    cnpj: "",
    cpf: "",
    telefone: "",
    segmento: "",
    segmento_outro: "",
  });

  const set = (campo: keyof typeof form, valor: string) =>
    setForm((f) => ({ ...f, [campo]: valor }));

  const ultimoDocChecado = useRef<string>("");

  // Verificação do documento: só quando completo e localmente válido, com debounce.
  useEffect(() => {
    if (docTipo === "nenhum") {
      setErroDoc(null);
      return;
    }
    const valor = docTipo === "cpf" ? form.cpf : form.cnpj;
    const digitos = somenteDigitos(valor);

    if (!digitos) {
      setErroDoc(null);
      return;
    }
    if (docTipo === "cnpj" && digitos.length !== 14) {
      setErroDoc(digitos.length > 0 ? CNPJ_INVALIDO : null);
      return;
    }
    if (docTipo === "cpf") {
      if (digitos.length < 11) {
        setErroDoc(null);
        return;
      }
      if (!cpfValido(digitos)) {
        setErroDoc(CPF_INVALIDO);
        return;
      }
    }

    const chave = `${docTipo}:${digitos}`;
    if (ultimoDocChecado.current === chave) return;

    let cancelado = false;
    const t = setTimeout(async () => {
      setChecandoDoc(true);
      setErroDoc(null);
      try {
        const r = await checarDoc({
          data: { campo: docTipo, valor: digitos, sessao: idSessao() },
        });
        if (cancelado) return;
        ultimoDocChecado.current = chave;
        setErroDoc(
          r.disponivel ? null : docTipo === "cpf" ? CPF_DUPLICADO_MSG : CNPJ_DUPLICADO_MSG,
        );
      } catch (e) {
        if (!cancelado) setErroDoc(e instanceof Error ? e.message : null);
      } finally {
        if (!cancelado) setChecandoDoc(false);
      }
    }, 600);

    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [docTipo, form.cpf, form.cnpj, checarDoc]);

  async function avancar1(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setErroEmail(null);
    if (form.senha.length < 6) return setErro("A senha precisa ter ao menos 6 caracteres.");
    if (form.senha !== form.confirmar) return setErro("As senhas não conferem.");

    setChecandoEmail(true);
    try {
      const r = await checarEmail({
        data: { email: form.email.trim(), sessao: idSessao() },
      });
      if (!r.disponivel) {
        setErroEmail(EMAIL_DUPLICADO);
        return;
      }
      setEtapa(2);
    } catch (err) {
      setErroEmail(err instanceof Error ? err.message : "Não foi possível validar o e-mail.");
    } finally {
      setChecandoEmail(false);
    }
  }

  function avancar2(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (form.empresa.trim().length < 2) return setErro("Informe o nome da empresa.");
    if (erroDoc || checandoDoc) return;
    if (docTipo === "cnpj") {
      const d = somenteDigitos(form.cnpj);
      if (d && d.length !== 14) return setErroDoc(CNPJ_INVALIDO);
    }
    if (docTipo === "cpf") {
      const d = somenteDigitos(form.cpf);
      if (d && !cpfValido(d)) return setErroDoc(CPF_INVALIDO);
    }
    setEtapa(3);
  }

  async function finalizar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!form.segmento) return setErro("Selecione o segmento da empresa.");
    setEnviando(true);
    try {
      await criar({
        data: {
          nome: form.nome.trim(),
          email: form.email.trim(),
          senha: form.senha,
          empresa: form.empresa.trim(),
          documento_tipo: docTipo === "nenhum" ? null : docTipo,
          cnpj: docTipo === "cnpj" ? somenteDigitos(form.cnpj) || null : null,
          cpf: docTipo === "cpf" ? somenteDigitos(form.cpf) || null : null,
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
            <Logo variante="simbolo" className="h-7 w-7" />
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
                  onChange={(e) => {
                    set("email", e.target.value);
                    if (erroEmail) setErroEmail(null);
                  }}
                  placeholder="Digite seu e-mail"
                  aria-invalid={!!erroEmail}
                  required
                />
                {erroEmail && <p className="text-xs font-medium text-destructive">{erroEmail}</p>}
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
              <Button type="submit" className="w-full" disabled={checandoEmail}>
                {checandoEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : "Continuar"}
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
                <Label>Tipo de documento (opcional)</Label>
                <Select
                  value={docTipo}
                  onValueChange={(v) => {
                    setDocTipo(v as DocTipo);
                    setErroDoc(null);
                    ultimoDocChecado.current = "";
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cpf">CPF</SelectItem>
                    <SelectItem value="cnpj">CNPJ</SelectItem>
                    <SelectItem value="nenhum">Não informar agora</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {docTipo === "cnpj" && (
                <div className="space-y-2">
                  <Label htmlFor="cnpj">CNPJ</Label>
                  <Input
                    id="cnpj"
                    inputMode="numeric"
                    value={mascararCnpj(form.cnpj)}
                    onChange={(e) => set("cnpj", somenteDigitos(e.target.value).slice(0, 14))}
                    placeholder="00.000.000/0000-00"
                    aria-invalid={!!erroDoc}
                  />
                  {checandoDoc && (
                    <p className="text-xs text-muted-foreground">Verificando disponibilidade…</p>
                  )}
                  {erroDoc && <p className="text-xs font-medium text-destructive">{erroDoc}</p>}
                </div>
              )}

              {docTipo === "cpf" && (
                <div className="space-y-2">
                  <Label htmlFor="cpf">CPF</Label>
                  <Input
                    id="cpf"
                    inputMode="numeric"
                    value={mascararCpf(form.cpf)}
                    onChange={(e) => set("cpf", somenteDigitos(e.target.value).slice(0, 11))}
                    placeholder="000.000.000-00"
                    aria-invalid={!!erroDoc}
                  />
                  {checandoDoc && (
                    <p className="text-xs text-muted-foreground">Verificando disponibilidade…</p>
                  )}
                  {erroDoc && <p className="text-xs font-medium text-destructive">{erroDoc}</p>}
                </div>
              )}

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
              <Button type="submit" className="w-full" disabled={!!erroDoc || checandoDoc}>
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
