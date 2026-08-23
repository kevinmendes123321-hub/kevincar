import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Bike,
  Briefcase,
  Camera,
  Car,
  Check,
  CheckCircle2,
  ClipboardList,
  Cpu,
  Crown,
  DollarSign,
  LayoutGrid,
  Link2,
  ListChecks,
  MessageCircle,
  Menu,
  Package,
  Printer,
  ScanLine,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserCog,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Demonstracao } from "@/components/marketing/demonstracao";
import { MARCA, linkSuporte } from "@/lib/marca";
import {
  BENEFICIOS,
  CTA_PRIMARIO,
  CTA_SECUNDARIO,
  FAQ,
  PASSOS,
  PLANOS_VENDA,
  RECURSOS_VITRINE,
  SEGMENTOS_VITRINE,
  TESTE_DIAS,
  brlMes,
} from "@/lib/vendas";

const ICONES: Record<string, typeof Wrench> = {
  BarChart3,
  Bike,
  Briefcase,
  Camera,
  Car,
  CheckCircle2,
  ClipboardList,
  Cpu,
  DollarSign,
  LayoutGrid,
  Link2,
  ListChecks,
  MessageCircle,
  Package,
  Printer,
  ScanLine,
  Smartphone,
  Sparkles,
  UserCog,
  Users,
  Wrench,
  Zap,
};

const Icone = ({ nome, className }: { nome: string; className?: string }) => {
  const Comp = ICONES[nome] ?? Sparkles;
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 transition-transform group-hover:scale-110">
      <Comp className={cn("h-5 w-5 text-primary", className)} aria-hidden />
    </div>
  );
};

const LINKS_NAV = [
  { href: "#recursos", texto: "Recursos" },
  { href: "#planos", texto: "Planos" },
  { href: "#como-funciona", texto: "Como funciona" },
  { href: "#duvidas", texto: "Dúvidas" },
];

function BotaoTeste({ className }: { className?: string }) {
  return (
    <Button asChild size="lg" className={className}>
      <Link to="/criar-conta">
        {CTA_PRIMARIO}
        <ArrowRight className="ml-1 h-4 w-4" aria-hidden />
      </Link>
    </Button>
  );
}

function Header({ aoEntrar }: { aoEntrar?: () => void }) {
  const [aberto, setAberto] = useState(false);

  const entrar = aoEntrar ? (
    <Button variant="ghost" onClick={aoEntrar}>
      Entrar
    </Button>
  ) : (
    <Button variant="ghost" asChild>
      <a href="/">Entrar</a>
    </Button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-[#020806]/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <a href="#inicio" className="flex items-center transition-opacity hover:opacity-80" aria-label={`${MARCA.nome} — início`}>
          <Logo variante="completa-escura" className="h-8 w-auto" />
        </a>

        <nav aria-label="Navegação principal" className="ml-6 hidden items-center gap-1 md:flex">
          {LINKS_NAV.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-2 text-sm font-semibold text-[#9CA9A1] transition-all hover:text-white"
            >
              {l.texto}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          {entrar}
          <Button asChild className="rounded-xl bg-primary px-6 font-bold shadow-lg shadow-primary/20 hover:translate-y-[-1px]">
            <Link to="/criar-conta">Testar grátis</Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setAberto((v) => !v)}
          aria-expanded={aberto}
          aria-label={aberto ? "Fechar menu" : "Abrir menu"}
          className="ml-auto inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-foreground md:hidden"
        >
          {aberto ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      {aberto && (
        <div className="border-t border-border bg-background md:hidden">
          <nav aria-label="Navegação" className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3">
            {LINKS_NAV.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setAberto(false)}
                className="rounded-md px-3 py-3 text-sm font-medium text-foreground hover:bg-muted"
              >
                {l.texto}
              </a>
            ))}
            <div className="mt-2 flex flex-col gap-2">
              {entrar}
              <Button asChild>
                <Link to="/criar-conta">Testar grátis</Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function Secao({
  id,
  className,
  children,
}: {
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={cn("relative overflow-hidden", className)}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">{children}</div>
    </section>
  );
}

export function PaginaVendas({ aoEntrar }: { aoEntrar?: () => void }) {
  const raizRef = useRef<HTMLDivElement>(null);

  // A landing tem tema escuro fixo: mantém o fundo da rolagem escuro sem
  // alterar o tema das telas internas.
  useEffect(() => {
    const el = raizRef.current;
    if (!el) return;
    const anterior = document.body.style.backgroundColor;
    document.body.style.backgroundColor = getComputedStyle(el).backgroundColor;
    return () => {
      document.body.style.backgroundColor = anterior;
    };
  }, []);

  return (
    <div
      id="inicio"
      ref={raizRef}
      style={{ colorScheme: "dark" }}
      className="dark min-h-screen w-full overflow-x-hidden bg-[#020806] text-[#F8FAF9]"
    >
      <Header {...(aoEntrar ? { aoEntrar } : {})} />

      {/* HERO */}
      <Secao>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-center">
          <div>
            <Badge variant="secondary" className="mb-6 flex w-fit items-center gap-1.5 border-primary/20 bg-primary/10 px-3 py-1 text-[11px] font-bold tracking-wide text-primary uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              {TESTE_DIAS} dias grátis · sem cartão de crédito
            </Badge>
            <h1 className="text-4xl font-black leading-[1.1] tracking-tighter sm:text-6xl lg:text-7xl">
              Gestão simples.
              <br />
              <span className="text-primary">Negócio organizado.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base font-medium text-[#9CA9A1] sm:text-lg">
              O {MARCA.nome} centraliza clientes, serviços, ordens de serviço, financeiro, equipe e
              estoque em um só lugar — no computador e no celular.
            </p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <BotaoTeste className="rounded-2xl bg-primary px-8 py-7 text-lg font-black shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all" />
              <Button asChild size="lg" variant="outline" className="rounded-2xl border-primary/30 bg-[#06150D] py-7 text-lg font-black text-white hover:bg-primary/5 hover:border-primary/50 transition-all">
                <a href="#planos">{CTA_SECUNDARIO}</a>
              </Button>
            </div>
            <ul className="mt-6 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {[
                `${TESTE_DIAS} dias com o Premium completo`,
                "Sem cartão de crédito",
                "Funciona no celular",
                "Cancelamento quando quiser",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <Demonstracao />
        </div>
      </Secao>

      {/* BENEFÍCIOS */}
      <Secao className="bg-[#04100B]">
        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">O que muda no seu dia a dia</h2>
        <p className="mt-4 max-w-2xl font-medium text-[#9CA9A1]">
          Menos caderno, menos planilha e menos serviço esquecido no grupo do WhatsApp.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFICIOS.map((b) => (
            <Card key={b.titulo} className="group h-full border-primary/10 bg-[#06150D] transition-all hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5">
              <CardContent className="flex flex-col gap-4 p-7">
                <Icone nome={b.icone} />
                <div className="space-y-2">
                  <h3 className="text-lg font-black tracking-tight text-[#F8FAF9]">{b.titulo}</h3>
                  <p className="text-sm font-medium leading-relaxed text-[#9CA9A1]">{b.texto}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Secao>

      {/* RECURSOS */}
      <Secao id="recursos">
        <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Tudo o que já está pronto para usar</h2>
        <p className="mt-4 max-w-2xl font-medium text-[#9CA9A1]">
          Recursos disponíveis hoje no {MARCA.nome}, conforme o plano contratado.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RECURSOS_VITRINE.map((r) => (
            <div key={r.nome} className="group flex flex-col items-start gap-4 rounded-2xl border border-primary/5 bg-[#06150D]/50 p-6 transition-all hover:border-primary/20 hover:bg-[#06150D]">
              <Icone nome={r.icone} />
              <div>
                <h3 className="text-sm font-black tracking-tight text-[#F8FAF9]">{r.nome}</h3>
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#9CA9A1]">{r.texto}</p>
              </div>
            </div>
          ))}
        </div>
      </Secao>

      {/* COMO FUNCIONA */}
      <Secao id="como-funciona" className="bg-[#04100B]">
        <h2 className="text-3xl font-black tracking-tight text-[#F8FAF9] sm:text-4xl">Como funciona</h2>
        <p className="mt-4 max-w-2xl font-medium text-[#9CA9A1]">
          Três passos para colocar o negócio no lugar.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {PASSOS.map((p) => (
            <div key={p.numero} className="group relative flex flex-col items-center text-center gap-5 rounded-3xl border border-primary/5 bg-[#06150D] p-8 transition-all hover:border-primary/20">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary font-black text-primary-foreground shadow-lg shadow-primary/20 transition-transform group-hover:scale-110">
                {p.numero}
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-black tracking-tight text-[#F8FAF9]">{p.titulo}</h3>
                <p className="text-sm font-medium leading-relaxed text-[#9CA9A1]">{p.texto}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-12 flex justify-center">
          <BotaoTeste className="rounded-2xl bg-primary px-8 py-7 text-lg font-black shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all" />
        </div>
      </Secao>

      {/* SEGMENTOS */}
      <Secao>
        <h2 className="text-3xl font-black tracking-tight sm:text-4xl text-[#F8FAF9]">Feito para quem trabalha com serviços</h2>
        <p className="mt-4 max-w-2xl font-medium text-[#9CA9A1]">
          Os nomes das telas se adaptam ao seu segmento — de veículos a itens e equipamentos.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SEGMENTOS_VITRINE.map((s) => (
            <div
              key={s.nome}
              className="group flex items-center justify-between gap-4 rounded-2xl border border-primary/5 bg-[#06150D] px-6 py-5 transition-all hover:border-primary/20 hover:bg-[#06150D]/80"
            >
              <div className="flex items-center gap-4">
                <Icone nome={s.icone} />
                <span className="text-base font-black tracking-tight text-[#F8FAF9]">{s.nome}</span>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9CA9A1] opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-1" />
            </div>
          ))}
        </div>
      </Secao>

      {/* PLANOS */}
      <Secao id="planos" className="bg-[#04100B]">
        <h2 className="text-3xl font-black tracking-tight text-[#F8FAF9] sm:text-4xl">Planos</h2>
        <p className="mt-4 max-w-2xl font-medium text-[#9CA9A1]">
          Comece com {TESTE_DIAS} dias grátis no Premium e escolha depois o plano ideal.
        </p>
        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-3">
          {PLANOS_VENDA.map((p) => {
            const Icon = p.id === "basico" ? BarChart3 : p.id === "profissional" ? Briefcase : Crown;

            return (
              <Card
                key={p.id}
                className={cn(
                  "relative flex h-full flex-col overflow-hidden border-primary/10 bg-[#06150D] transition-all hover:border-primary/30 hover:shadow-2xl hover:shadow-primary/5",
                  p.destaque ? "ring-2 ring-primary shadow-xl shadow-primary/10 scale-105 z-10" : ""
                )}
              >
                {p.destaque && (
                  <div className="absolute right-0 top-0 bg-primary px-4 py-1.5 text-[10px] font-black text-primary-foreground uppercase tracking-widest rounded-bl-xl shadow-lg">
                    MAIS ESCOLHIDO
                  </div>
                )}

                <CardContent className="flex h-full flex-1 flex-col p-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10 shadow-inner">
                    <Icon className="h-6 w-6 text-success" />
                  </div>

                  <h3 className="text-2xl font-black tracking-tight text-[#F8FAF9]">{p.nome}</h3>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[#9CA9A1]">{p.resumo}</p>

                  <div className="mt-8 flex items-baseline gap-1.5">
                    <span className="text-sm font-black text-[#9CA9A1]">R$</span>
                    <span className="text-5xl font-black tracking-tighter text-[#F8FAF9]">
                      {p.preco.toFixed(2).replace(".", ",")}
                    </span>
                    <span className="text-sm font-black text-[#9CA9A1]">/mês</span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-primary">
                    <Users className="h-3.5 w-3.5" />
                    Até {p.usuarios} usuários · OS ILIMITADAS
                  </div>

                  <ul className="mt-8 flex-1 space-y-4">
                    {p.itens.map((i) => {
                      const isLegacy = i.startsWith("Tudo do ");
                      return (
                        <li key={i} className="flex items-start gap-3 text-sm">
                          <div className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 transition-transform hover:scale-110">
                            <Check className="h-3 w-3 text-primary" aria-hidden />
                          </div>
                          <span
                            className={cn(
                              "font-semibold leading-tight",
                              isLegacy ? "text-primary" : "text-[#9CA9A1]"
                            )}
                          >
                            {isLegacy ? `${i} +` : i}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <Button
                    asChild
                    className={cn(
                      "mt-10 h-14 w-full rounded-2xl font-black shadow-lg transition-all active:scale-95",
                      p.destaque
                        ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-primary/30"
                        : "border-primary/20 bg-[#06150D] text-[#F8FAF9] hover:bg-primary/5 hover:border-primary/50 shadow-black/10"
                    )}
                    variant={p.destaque ? "default" : "outline"}
                  >
                    <Link to="/criar-conta">{CTA_PRIMARIO}</Link>
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="mt-10 flex items-center justify-center gap-3 rounded-2xl border border-primary/5 bg-[#06150D] p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
            <Zap className="h-5 w-5 text-primary" />
          </div>
          <p className="text-sm font-semibold text-[#9CA9A1]">
            Funcionários sem acesso ao sistema podem ser cadastrados sem ocupar vaga de usuário.
          </p>
        </div>
      </Secao>

      {/* TESTE GRÁTIS */}
      <Secao>
        <div className="group relative overflow-hidden rounded-[2.5rem] border border-primary/20 bg-[#06150D] p-10 sm:p-16 text-center">
          <div className="absolute inset-0 bg-primary/5 blur-3xl" />
          <div className="relative z-10 space-y-8">
            <h2 className="text-3xl font-black tracking-tighter text-[#F8FAF9] sm:text-5xl">
              Teste o {MARCA.nome} completo por {TESTE_DIAS} dias
            </h2>
            <div className="flex flex-wrap justify-center gap-6">
              {[
                "Acesso Premium liberado",
                "Sem limitação de recursos",
                "Depois você escolhe o plano"
              ].map(item => (
                <div key={item} className="flex items-center gap-2 rounded-full bg-primary/10 px-5 py-2.5 text-sm font-black text-primary border border-primary/10">
                  <Check className="h-4 w-4" />
                  {item}
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-center">
              <BotaoTeste className="rounded-2xl bg-primary px-10 py-8 text-xl font-black shadow-2xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all" />
            </div>
          </div>
        </div>
      </Secao>

      {/* FAQ */}
      <Secao id="duvidas" className="bg-muted/40">
        <h2 className="text-3xl font-black tracking-tight text-[#F8FAF9] sm:text-4xl">Dúvidas frequentes</h2>
        <Accordion type="single" collapsible className="mt-10 space-y-4">
          {FAQ.map((f) => (
            <AccordionItem key={f.pergunta} value={f.pergunta} className="rounded-2xl border border-primary/5 bg-[#06150D] px-6 transition-all hover:border-primary/20">
              <AccordionTrigger className="py-5 text-left text-base font-black tracking-tight text-[#F8FAF9] hover:no-underline">
                {f.pergunta}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-sm font-medium leading-relaxed text-[#9CA9A1]">
                {f.resposta}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Secao>

      {/* CTA FINAL */}
      <Secao className="bg-[#020806]">
        <div className="relative rounded-[3rem] border border-primary/10 bg-[#06150D] p-12 sm:p-20 text-center overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          <div className="relative z-10 space-y-6">
            <h2 className="text-4xl font-black tracking-tighter text-[#F8FAF9] sm:text-6xl">
              Comece a organizar seu negócio hoje.
            </h2>
            <p className="mx-auto max-w-xl text-lg font-medium text-[#9CA9A1]">
              Crie sua conta e use o {MARCA.nome} completo por {TESTE_DIAS} dias, sem cartão de
              crédito.
            </p>
            <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
              <BotaoTeste className="rounded-2xl bg-primary px-10 py-8 text-xl font-black shadow-2xl shadow-primary/30 hover:scale-105 active:scale-95 transition-all" />
              <Button asChild size="lg" variant="outline" className="rounded-2xl border-primary/20 bg-transparent py-8 text-xl font-black text-[#F8FAF9] hover:bg-primary/5 hover:border-primary/50 transition-all">
                <a href="#planos">{CTA_SECUNDARIO}</a>
              </Button>
            </div>
          </div>
        </div>
      </Secao>

      <FooterPublico logoEscura {...(aoEntrar ? { aoEntrar } : {})} />
    </div>
  );
}

export function FooterPublico({
  aoEntrar,
  logoEscura,
}: {
  aoEntrar?: () => void;
  logoEscura?: boolean;
}) {
  return (
    <footer className="border-t border-white/5 bg-[#020806] text-[#F8FAF9]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 space-y-4">
          <Logo variante={logoEscura ? "completa-escura" : "completa"} className="h-8 w-auto" />
          <p className="max-w-sm text-sm font-medium text-[#9CA9A1]">{MARCA.descricaoCurta}</p>
          <div className="flex items-center gap-2 rounded-xl border border-primary/10 bg-primary/5 px-4 py-2.5 text-xs font-black text-primary uppercase tracking-widest">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            Ambiente Seguro & Criptografado
          </div>
        </div>

        <nav aria-label="Institucional">
          <h2 className="text-sm font-black uppercase tracking-widest text-[#F8FAF9]">Gestor Pro</h2>
          <ul className="mt-6 space-y-3 text-sm font-semibold text-[#9CA9A1]">
            <li>
              <a href="/inicio#recursos" className="transition-colors hover:text-white">
                Recursos
              </a>
            </li>
            <li>
              <a href="/inicio#planos" className="transition-colors hover:text-white">
                Planos
              </a>
            </li>
            <li>
              <a href="/inicio#duvidas" className="transition-colors hover:text-white">
                Dúvidas
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-label="Suporte e legal">
          <h2 className="text-sm font-black uppercase tracking-widest text-[#F8FAF9]">Ajuda</h2>
          <ul className="mt-6 space-y-3 text-sm font-semibold text-[#9CA9A1]">
            <li>
              <a
                href={linkSuporte()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 transition-colors hover:text-white"
              >
                <MessageCircle className="h-4 w-4 text-primary" aria-hidden />
                Suporte WhatsApp
              </a>
            </li>
            <li>
              <Link to="/termos" className="transition-colors hover:text-white">
                Termos de Uso
              </Link>
            </li>
            <li>
              <Link to="/privacidade" className="transition-colors hover:text-white">
                Política de Privacidade
              </Link>
            </li>
            <li>
              {aoEntrar ? (
                <button type="button" onClick={aoEntrar} className="hover:text-foreground">
                  Entrar
                </button>
              ) : (
                <a href="/" className="hover:text-foreground">
                  Entrar
                </a>
              )}
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {MARCA.nome}. Todos os direitos reservados.
      </div>
    </footer>
  );
}
