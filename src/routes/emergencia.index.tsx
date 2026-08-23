import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Loader2, MapPin, Send, Camera } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Logo } from "@/components/logo";
import { criarChamado, estimarTaxa } from "@/lib/emergencia.functions";
import {
  TELEFONE_INVALIDO,
  mascararTelefone,
  normalizarTelefoneEntrada,
  telefoneValido,
} from "@/lib/telefone";

export const Route = createFileRoute("/emergencia/")({
  head: () => ({
    meta: [
      { title: "Atendimento Emergencial | Gestor Pro" },
      {
        name: "description",
        content:
          "Autoelétrica e injeção eletrônica com atendimento emergencial até 03:00. Solicite socorro pelo celular.",
      },
      { property: "og:title", content: "Atendimento Emergencial | Gestor Pro" },
      {
        property: "og:description",
        content: "Socorro automotivo elétrico e injeção eletrônica até 03:00.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EmergenciaPage,
});

const perguntas = [
  { id: "painel_acende", label: "O painel acende?" },
  { id: "motor_gira", label: "O motor gira ao tentar ligar?" },
  { id: "pegou_e_morreu", label: "O carro pegou e morreu?" },
  { id: "luz_injecao", label: "A luz da injeção está acesa?" },
  { id: "suspeita_bateria", label: "Suspeita de bateria descarregada?" },
] as const;

const opcoes = [
  { valor: "sim", label: "Sim" },
  { valor: "nao", label: "Não" },
  { valor: "nao_sei", label: "Não sei" },
] as const;

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function EmergenciaPage() {
  const navigate = useNavigate();
  const enviar = useServerFn(criarChamado);
  const estimar = useServerFn(estimarTaxa);

  const [form, setForm] = useState({
    nome: "",
    whatsapp: "",
    veiculo: "",
    modelo: "",
    ano: "",
    placa: "",
    endereco: "",
    descricao: "",
  });
  const [respostas, setRespostas] = useState<Record<string, string>>({});
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [foto, setFoto] = useState<string | null>(null);
  const [aceite, setAceite] = useState(false);
  const [taxa, setTaxa] = useState<{ taxa: number; distancia_km: number | null } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [buscandoGps, setBuscandoGps] = useState(false);

  useEffect(() => {
    estimar({ data: { lat: coords?.lat ?? null, lng: coords?.lng ?? null } })
      .then((r) => setTaxa({ taxa: r.taxa, distancia_km: r.distancia_km }))
      .catch(() => setTaxa(null));
  }, [coords, estimar]);

  function usarGps() {
    if (!navigator.geolocation) {
      toast.error("Seu aparelho não permite localização.");
      return;
    }
    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setForm((f) => ({
          ...f,
          endereco:
            f.endereco ||
            `Localização GPS: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
        }));
        setBuscandoGps(false);
        toast.success("Localização capturada.");
      },
      () => {
        setBuscandoGps(false);
        toast.error("Não conseguimos pegar sua localização. Escreva o endereço.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function lerFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Foto muito grande (máx. 5 MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setFoto(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function submeter(e: React.FormEvent) {
    e.preventDefault();
    if (!aceite) {
      toast.error("É preciso aceitar as condições do atendimento.");
      return;
    }
    if (!telefoneValido(form.whatsapp)) {
      toast.error(TELEFONE_INVALIDO);
      return;
    }
    setEnviando(true);
    try {
      const res = await enviar({
        data: {
          ...form,
          modelo: form.modelo || undefined,
          ano: form.ano || undefined,
          placa: form.placa || undefined,
          lat: coords?.lat ?? null,
          lng: coords?.lng ?? null,
          painel_acende: respostas["painel_acende"],
          motor_gira: respostas["motor_gira"],
          pegou_e_morreu: respostas["pegou_e_morreu"],
          luz_injecao: respostas["luz_injecao"],
          suspeita_bateria: respostas["suspeita_bateria"],
          aceite_termos: true as const,
          ...(foto ? { foto_base64: foto } : {}),
        },
      });
      navigate({ to: "/emergencia/$token", params: { token: res.token } });
    } catch {
      toast.error("Não foi possível enviar. Confira os dados e tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  const campo = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value })),
  });

  return (
    <div className="min-h-screen bg-muted/40 pb-16">
      <header className="bg-sidebar px-4 py-6 text-sidebar-foreground">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <Logo variante="simbolo" className="h-12 w-12" />
          <div>
            <h1 className="text-lg font-extrabold leading-tight">
              🚨 Atendimento Emergencial
            </h1>
            <p className="text-xs text-sidebar-foreground/70">
              Autoelétrica e Injeção Eletrônica — atendimento emergencial até 03:00.
            </p>
          </div>
        </div>
      </header>

      <form onSubmit={submeter} className="mx-auto mt-4 max-w-lg space-y-4 px-4">
        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Seus dados
          </h2>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="nome">Nome completo</Label>
              <Input id="nome" required maxLength={120} {...campo("nome")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <Input
                id="whatsapp"
                required
                inputMode="tel"
                placeholder="(00) 00000-0000"
                maxLength={16}
                value={mascararTelefone(form.whatsapp)}
                onChange={(e) =>
                  setForm((f) => ({ ...f, whatsapp: normalizarTelefoneEntrada(e.target.value) }))
                }
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Veículo
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="veiculo">Veículo</Label>
              <Input id="veiculo" required maxLength={60} {...campo("veiculo")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="modelo">Modelo</Label>
              <Input id="modelo" maxLength={60} {...campo("modelo")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ano">Ano</Label>
              <Input id="ano" inputMode="numeric" maxLength={10} {...campo("ano")} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="placa">Placa (opcional)</Label>
              <Input id="placa" maxLength={10} className="uppercase" {...campo("placa")} />
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Onde você está
          </h2>
          <div className="space-y-3">
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              onClick={usarGps}
              disabled={buscandoGps}
            >
              {buscandoGps ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MapPin className="h-4 w-4" />
              )}
              Usar minha localização (GPS)
            </Button>
            <div className="space-y-1.5">
              <Label htmlFor="endereco">Endereço / referência</Label>
              <Textarea id="endereco" required rows={2} maxLength={300} {...campo("endereco")} />
            </div>
            {coords && (
              <p className="text-xs text-muted-foreground">
                GPS capturado: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-muted-foreground">
            O que está acontecendo
          </h2>
          <div className="space-y-1.5">
            <Label htmlFor="descricao">Descreva o defeito</Label>
            <Textarea id="descricao" required rows={3} maxLength={1000} {...campo("descricao")} />
          </div>

          <div className="mt-4 space-y-3">
            {perguntas.map((p) => (
              <div key={p.id}>
                <p className="text-sm font-medium text-foreground">{p.label}</p>
                <div className="mt-1.5 flex gap-2">
                  {opcoes.map((o) => (
                    <button
                      key={o.valor}
                      type="button"
                      onClick={() => setRespostas((r) => ({ ...r, [p.id]: o.valor }))}
                      className={`flex-1 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                        respostas[p.id] === o.valor
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-1.5">
            <Label htmlFor="foto">Foto (opcional)</Label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
              <Camera className="h-4 w-4" />
              {foto ? "Foto anexada — tocar para trocar" : "Anexar foto do problema"}
              <input
                id="foto"
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={lerFoto}
              />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-warning/40 bg-warning/10 p-4">
          <div className="flex gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
            <p className="text-sm leading-relaxed text-foreground">
              A oficina atua com elétrica automotiva e injeção eletrônica. A taxa de atendimento
              cobre deslocamento e avaliação inicial. Caso seja constatado defeito exclusivamente
              mecânico, a taxa de deslocamento não será devolvida.
            </p>
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm font-medium">
            <Checkbox
              checked={aceite}
              onCheckedChange={(v) => setAceite(v === true)}
              className="mt-0.5"
            />
            Li e concordo com as condições do atendimento.
          </label>
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Taxa de atendimento</p>
          <p className="text-3xl font-extrabold text-foreground">
            {taxa ? brl(taxa.taxa) : "—"}
          </p>
          {taxa?.distancia_km != null && (
            <p className="text-xs text-muted-foreground">
              Distância estimada: {taxa.distancia_km} km
            </p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            O valor do reparo NÃO está incluído e será informado depois da avaliação.
          </p>
        </section>

        <Button type="submit" size="lg" className="w-full" disabled={enviando || !aceite}>
          {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Solicitar atendimento
        </Button>
      </form>
    </div>
  );
}
