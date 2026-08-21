import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Upload, CheckCircle2, Copy } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import logoAsset from "@/assets/kevincar.png.asset.json";
import { consultarChamado, enviarComprovante } from "@/lib/emergencia.functions";

export const Route = createFileRoute("/emergencia/$token")({
  head: () => ({
    meta: [
      { title: "Acompanhar chamado | Gestor Pro" },
      {
        name: "description",
        content: "Acompanhe o status do seu chamado emergencial do Gestor Pro.",
      },
      { property: "og:title", content: "Acompanhar chamado | Gestor Pro" },
      {
        property: "og:description",
        content: "Status do atendimento emergencial em tempo real.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AcompanharChamado,
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const statusLabel: Record<string, string> = {
  aguardando_whatsapp: "Aguardando contato pelo WhatsApp",
  aguardando_pagamento: "Aguardando pagamento",
  novo: "Novo chamado",
  aceito: "Aceito",
  a_caminho: "A caminho",
  cheguei: "Cheguei",
  finalizado: "Finalizado",
  recusado: "Recusado",
  cancelado: "Cancelado",
};

const pagamentoLabel: Record<string, string> = {
  aguardando: "Aguardando pagamento",
  em_analise: "Comprovante em análise",
  pago: "Pago",
};

const soNumeros = (v: string) => v.replace(/\D/g, "");

const respostaLabel: Record<string, string> = {
  sim: "Sim",
  nao: "Não",
  nao_sei: "Não sei",
};

const dig = (v: unknown) => respostaLabel[String(v ?? "")] ?? "Não informado";

function montarMensagem(c: Record<string, unknown>) {
  const lat = c["lat"];
  const lng = c["lng"];
  const mapa =
    lat != null && lng != null
      ? `https://www.google.com/maps?q=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(c["endereco"] ?? ""))}`;
  const pagamento = pagamentoLabel[String(c["status_pagamento"])] ?? String(c["status_pagamento"]);
  const veiculo = [c["veiculo"], c["modelo"], c["placa"]].filter(Boolean).join(" ");

  return [
    "🚨 NOVO CHAMADO EMERGENCIAL — KEVIN CAR",
    "",
    `🆔 Chamado: #${String(c["id"] ?? "").slice(0, 8).toUpperCase()}`,
    "",
    `👤 Cliente: ${String(c["nome"] ?? "")}`,
    `📞 WhatsApp: ${String(c["whatsapp"] ?? "")}`,
    "",
    `🚗 Veículo: ${veiculo}`,
    `📅 Ano: ${String(c["ano"] ?? "Não informado")}`,
    "",
    "⚠️ Problema informado:",
    String(c["descricao"] ?? ""),
    "",
    "📍 Endereço:",
    String(c["endereco"] ?? ""),
    "",
    "🗺️ Localização:",
    mapa,
    "",
    `💰 Taxa de deslocamento: R$ ${Number(c["taxa"] ?? 0).toFixed(2).replace(".", ",")}`,
    "",
    `💳 Status do pagamento: ${pagamento}`,
    "",
    "Diagnóstico informado pelo cliente:",
    "",
    `• Painel acende: ${dig(c["painel_acende"])}`,
    `• Motor gira ao tentar ligar: ${dig(c["motor_gira"])}`,
    `• Carro pegou e morreu: ${dig(c["pegou_e_morreu"])}`,
    `• Luz da injeção acesa: ${dig(c["luz_injecao"])}`,
    `• Suspeita de bateria descarregada: ${dig(c["suspeita_bateria"])}`,
    "",
    "Estou aguardando confirmação do atendimento.",
  ].join("\n");
}

function AcompanharChamado() {
  const { token } = Route.useParams();
  const consultar = useServerFn(consultarChamado);
  const enviar = useServerFn(enviarComprovante);
  const [enviando, setEnviando] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["chamado-publico", token],
    queryFn: () => consultar({ data: { token } }),
    refetchInterval: 15000,
  });

  async function anexar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Arquivo muito grande (máx. 5 MB).");
      return;
    }
    setEnviando(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        await enviar({ data: { token, arquivo_base64: String(reader.result) } });
        toast.success("Comprovante enviado! Aguarde a confirmação.");
        refetch();
      } catch {
        toast.error("Não foi possível enviar o comprovante.");
      } finally {
        setEnviando(false);
      }
    };
    reader.readAsDataURL(file);
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4 text-center">
        <p className="text-sm text-muted-foreground">Chamado não encontrado.</p>
      </div>
    );
  }

  const c = data.chamado as Record<string, unknown>;
  const status = String(c["status"]);
  const pagamento = String(c["status_pagamento"]);
  const pix = data.pix as {
    pix_chave?: string | null;
    pix_nome?: string | null;
    whatsapp_oficina?: string | null;
  } | null;

  const zapOficina = soNumeros(String(pix?.whatsapp_oficina ?? ""));
  const linkWhats = zapOficina
    ? `https://wa.me/${zapOficina.length <= 11 ? `55${zapOficina}` : zapOficina}?text=${encodeURIComponent(montarMensagem(c))}`
    : null;


  return (
    <div className="min-h-screen bg-muted/40 pb-16">
      <header className="bg-sidebar px-4 py-6 text-sidebar-foreground">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <img src={logoAsset.url} alt="Gestor Pro" className="h-12 w-12 rounded-xl object-cover" />
          <div>
            <h1 className="text-lg font-extrabold leading-tight">Seu chamado</h1>
            <p className="text-xs text-sidebar-foreground/70">Kevin Car — atendimento emergencial</p>
          </div>
        </div>
      </header>

      <div className="mx-auto mt-4 max-w-lg space-y-4 px-4">
        <section className="rounded-2xl border border-primary/30 bg-card p-4 shadow-sm">
          <h2 className="text-lg font-extrabold text-foreground">
            ✅ Solicitação preenchida com sucesso
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Para solicitar seu atendimento, envie agora os dados do chamado para o WhatsApp da
            Kevin Car.
          </p>
          <p className="mt-3 rounded-lg bg-muted p-3 text-xs font-medium text-foreground">
            Seu atendimento ainda não está confirmado. Envie esta mensagem pelo WhatsApp e aguarde
            a confirmação do Gestor Pro.
          </p>
          {linkWhats ? (
            <Button
              asChild
              className="mt-4 h-14 w-full bg-[#25D366] text-base font-extrabold text-white hover:bg-[#1FB855]"
            >
              <a href={linkWhats} target="_blank" rel="noopener noreferrer">
                🟢 ENVIAR CHAMADO PELO WHATSAPP
              </a>
            </Button>
          ) : (
            <p className="mt-4 text-sm text-destructive">
              O WhatsApp da oficina ainda não está configurado. Ligue para a Kevin Car para
              confirmar o atendimento.
            </p>
          )}
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Status</p>
          <p className="text-2xl font-extrabold text-foreground">{statusLabel[status] ?? status}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Pagamento: {pagamentoLabel[pagamento] ?? pagamento}
          </p>
        </section>

        <section className="rounded-2xl bg-card p-4 shadow-sm">
          <p className="text-sm text-muted-foreground">Taxa de atendimento</p>
          <p className="text-3xl font-extrabold text-foreground">{brl(Number(c["taxa"] ?? 0))}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            O valor do reparo NÃO está incluído e será informado depois da avaliação.
          </p>
        </section>

        {pagamento !== "pago" && (
          <section className="rounded-2xl bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Pagamento por Pix
            </h2>
            {pix?.pix_chave ? (
              <div className="mt-2 space-y-2">
                <p className="text-sm">
                  Chave: <span className="font-semibold">{pix.pix_chave}</span>
                </p>
                {pix.pix_nome && (
                  <p className="text-xs text-muted-foreground">Em nome de {pix.pix_nome}</p>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => {
                    navigator.clipboard?.writeText(pix.pix_chave ?? "");
                    toast.success("Chave Pix copiada.");
                  }}
                >
                  <Copy className="h-4 w-4" /> Copiar chave Pix
                </Button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Entraremos em contato pelo WhatsApp com os dados de pagamento.
              </p>
            )}

            <label className="mt-4 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border px-3 py-3 text-sm font-medium text-muted-foreground">
              {enviando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              Enviar comprovante
              <input
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={anexar}
              />
            </label>
          </section>
        )}

        {pagamento === "pago" && (
          <div className="flex items-center gap-2 rounded-2xl bg-primary/10 p-4 text-sm font-medium text-foreground">
            <CheckCircle2 className="h-5 w-5 text-primary" />
            Pagamento confirmado. Já estamos com o seu chamado.
          </div>
        )}

        <section className="rounded-2xl bg-card p-4 text-sm shadow-sm">
          <p className="font-semibold text-foreground">{String(c["veiculo"] ?? "")}</p>
          <p className="text-muted-foreground">{String(c["endereco"] ?? "")}</p>
          <p className="mt-2 text-muted-foreground">{String(c["descricao"] ?? "")}</p>
        </section>

        <p className="text-center text-xs text-muted-foreground">
          Guarde este link para acompanhar seu atendimento.
        </p>
      </div>
    </div>
  );
}
