import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Phone,
  MessageCircle,
  Navigation,
  Check,
  X,
  Truck,
  MapPin,
  Flag,
  BellRing,
  BellOff,
  Loader2,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  listarChamados,
  atualizarStatusChamado,
  confirmarPagamento,
  excluirChamado,
} from "@/lib/emergencia.functions";


export const Route = createFileRoute("/emergencias")({
  head: () => ({
    meta: [
      { title: "Emergências | Kevin Car" },
      {
        name: "description",
        content: "Painel de chamados emergenciais: aceitar, recusar e acompanhar atendimentos.",
      },
      { property: "og:title", content: "Emergências | Kevin Car" },
      { property: "og:description", content: "Gestão dos chamados de socorro automotivo." },
    ],
  }),
  component: EmergenciasPage,
});

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const statusLabel: Record<string, string> = {
  aguardando_pagamento: "Aguardando pagamento",
  novo: "Novo chamado",
  aceito: "Aceito",
  a_caminho: "A caminho",
  cheguei: "Cheguei",
  finalizado: "Finalizado",
  recusado: "Recusado",
  cancelado: "Cancelado",
};

const resposta: Record<string, string> = { sim: "Sim", nao: "Não", nao_sei: "Não sei" };

function soNumeros(v: string) {
  return v.replace(/\D/g, "");
}

function useAlarme(ativo: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    function tocar() {
      try {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctor) return;
        ctxRef.current ??= new Ctor();
        const ctx = ctxRef.current;
        void ctx.resume();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = 880;
        gain.gain.value = 0.12;
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } catch {
        /* ignore */
      }
      navigator.vibrate?.([300, 150, 300]);
    }

    if (!ativo) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      return;
    }
    tocar();
    timerRef.current = setInterval(tocar, 4000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
    };
  }, [ativo]);
}

function EmergenciasPage() {
  const listar = useServerFn(listarChamados);
  const mudarStatus = useServerFn(atualizarStatusChamado);
  const marcarPago = useServerFn(confirmarPagamento);
  const apagar = useServerFn(excluirChamado);

  const queryClient = useQueryClient();
  const [alarmeLigado, setAlarmeLigado] = useState(true);
  const notificados = useRef<Set<string>>(new Set());

  const { data: chamados = [], isLoading } = useQuery({
    queryKey: ["chamados-emergencia"],
    queryFn: () => listar(),
    refetchInterval: 5000,
  });

  const pendentes = useMemo(
    () => chamados.filter((c) => ["aguardando_pagamento", "novo"].includes(c.status)),
    [chamados],
  );


  useAlarme(alarmeLigado && pendentes.length > 0);

  useEffect(() => {
    if (typeof Notification === "undefined") return;
    if (Notification.permission === "default") void Notification.requestPermission();
    if (Notification.permission !== "granted") return;
    for (const c of pendentes) {
      if (notificados.current.has(c.id)) continue;
      notificados.current.add(c.id);
      new Notification("🚨 NOVO CHAMADO EMERGENCIAL", {
        body: "Cliente aguardando atendimento. Toque para visualizar.",
        icon: "/icon-192.png",
        tag: `chamado-${c.id}`,
        requireInteraction: true,
      });
    }
  }, [pendentes]);

  // Reforço periódico da notificação enquanto o chamado seguir sem resposta.
  useEffect(() => {
    if (pendentes.length === 0) return;
    const t = setInterval(() => {
      notificados.current.clear();
      void queryClient.invalidateQueries({ queryKey: ["chamados-emergencia"] });
    }, 120000);
    return () => clearInterval(t);
  }, [pendentes.length, queryClient]);

  async function acao(id: string, status: string) {
    try {
      await mudarStatus({ data: { id, status } });
      notificados.current.delete(id);
      await queryClient.invalidateQueries({ queryKey: ["chamados-emergencia"] });
      toast.success("Chamado atualizado.");
    } catch {
      toast.error("Não foi possível atualizar.");
    }
  }

  async function pagar(id: string, pago: boolean) {
    try {
      await marcarPago({ data: { id, pago } });
      await queryClient.invalidateQueries({ queryKey: ["chamados-emergencia"] });
      toast.success(pago ? "Pagamento confirmado." : "Pagamento reaberto.");
    } catch {
      toast.error("Não foi possível atualizar o pagamento.");
    }
  }

  async function excluir(id: string) {
    try {
      await apagar({ data: { id } });
      notificados.current.delete(id);
      await queryClient.invalidateQueries({ queryKey: ["chamados-emergencia"] });
      toast.success("Chamado excluído.");
    } catch {
      toast.error("Não foi possível excluir o chamado.");
    }
  }


  return (
    <div className="space-y-4">
      <PageHeader
        title="Emergências"
        subtitle={`${pendentes.length} chamado(s) aguardando resposta`}
        actions={
          <Button variant="outline" onClick={() => setAlarmeLigado((v) => !v)}>
            {alarmeLigado ? <BellRing className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            {alarmeLigado ? "Alarme ligado" : "Alarme desligado"}
          </Button>
        }
      />

      {isLoading && (
        <div className="flex justify-center py-10">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {!isLoading && chamados.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Nenhum chamado por enquanto.
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {chamados.map((c) => {
          const zap = soNumeros(String(c.whatsapp ?? ""));
          const mapa =
            c.lat && c.lng
              ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`
              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(String(c.endereco ?? ""))}`;
          const novo = ["aguardando_pagamento", "novo"].includes(c.status);

          return (
            <Card key={c.id} className={novo ? "border-2 border-destructive" : undefined}>
              <CardContent className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(c.created_at), "dd/MM/yyyy HH:mm")}
                    </p>
                    <p className="text-base font-bold text-foreground">{c.nome}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.veiculo} {c.modelo ?? ""} {c.ano ? `• ${c.ano}` : ""}{" "}
                      {c.placa ? `• ${c.placa}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                      {statusLabel[c.status] ?? c.status}
                    </span>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          aria-label="Excluir chamado"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir este chamado?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Essa ação não pode ser desfeita. O chamado de {c.nome} some da lista.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => excluir(c.id)}>
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>




                <p className="text-sm text-foreground">{c.descricao}</p>

                <div className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
                  <span>Painel: {resposta[c.painel_acende ?? ""] ?? "—"}</span>
                  <span>• Motor gira: {resposta[c.motor_gira ?? ""] ?? "—"}</span>
                  <span>• Morreu: {resposta[c.pegou_e_morreu ?? ""] ?? "—"}</span>
                  <span>• Injeção: {resposta[c.luz_injecao ?? ""] ?? "—"}</span>
                  <span>• Bateria: {resposta[c.suspeita_bateria ?? ""] ?? "—"}</span>
                </div>

                <div className="rounded-lg bg-muted/60 p-3 text-sm">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    {c.endereco}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Distância estimada: {c.distancia_km != null ? `${c.distancia_km} km` : "—"} •
                    Taxa: {brl(Number(c.taxa ?? 0))} • Pagamento: {c.status_pagamento}
                  </p>
                </div>

                {(c.foto_signed || c.comprovante_signed) && (
                  <div className="flex gap-2">
                    {c.foto_signed && (
                      <a href={c.foto_signed} target="_blank" rel="noreferrer" className="w-24">
                        <img src={c.foto_signed} alt="Foto do problema" className="rounded-lg" />
                      </a>
                    )}
                    {c.comprovante_signed && (
                      <a
                        href={c.comprovante_signed}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-primary underline"
                      >
                        Ver comprovante
                      </a>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <Button asChild variant="secondary" size="sm">
                    <a href={`tel:${zap}`}>
                      <Phone className="h-4 w-4" /> Ligar
                    </a>
                  </Button>
                  <Button asChild variant="secondary" size="sm">
                    <a href={`https://wa.me/55${zap}`} target="_blank" rel="noreferrer">
                      <MessageCircle className="h-4 w-4" /> WhatsApp
                    </a>
                  </Button>
                  <Button asChild variant="secondary" size="sm">
                    <a href={mapa} target="_blank" rel="noreferrer">
                      <Navigation className="h-4 w-4" /> Rota
                    </a>
                  </Button>
                </div>

                {c.status_pagamento !== "pago" && ["aguardando_pagamento", "novo"].includes(c.status) && (
                  <Button variant="secondary" className="w-full" onClick={() => pagar(c.id, true)}>
                    <Check className="h-4 w-4" /> Confirmar pagamento
                  </Button>
                )}

                {["aguardando_pagamento", "novo"].includes(c.status) ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Button onClick={() => acao(c.id, "aceito")}>
                      <Check className="h-4 w-4" /> ACEITAR
                    </Button>
                    <Button variant="destructive" onClick={() => acao(c.id, "recusado")}>
                      <X className="h-4 w-4" /> RECUSAR
                    </Button>
                  </div>

                ) : ["aceito", "a_caminho", "cheguei"].includes(c.status) ? (
                  <div className="grid grid-cols-3 gap-2">
                    <Button size="sm" variant="secondary" onClick={() => acao(c.id, "a_caminho")}>
                      <Truck className="h-4 w-4" /> A caminho
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => acao(c.id, "cheguei")}>
                      <MapPin className="h-4 w-4" /> Cheguei
                    </Button>
                    <Button size="sm" onClick={() => acao(c.id, "finalizado")}>
                      <Flag className="h-4 w-4" /> Finalizar
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
