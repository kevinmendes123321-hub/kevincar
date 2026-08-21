import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, CalendarX, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { consultarAgendamento, responderAgendamento } from "@/lib/agenda-portal.functions";
import { agendaStatusDef } from "@/lib/agenda-status";
import { brl } from "@/lib/utils";

export const Route = createFileRoute("/confirmar/$token")({
  head: () => ({
    meta: [
      { title: "Confirmar horário agendado" },
      {
        name: "description",
        content: "Confirme ou cancele o seu horário agendado em poucos toques.",
      },
      { property: "og:title", content: "Confirmar horário agendado" },
      {
        property: "og:description",
        content: "Veja os detalhes do seu horário e confirme sua presença.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConfirmarAgendamento,
});

const dataLonga = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { dateStyle: "full", timeStyle: "short" });

const hora = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

function ConfirmarAgendamento() {
  const { token } = Route.useParams();
  const consultar = useServerFn(consultarAgendamento);
  const responder = useServerFn(responderAgendamento);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["portal-agenda", token],
    queryFn: () => consultar({ data: { token } }),
    retry: false,
  });

  const enviar = useMutation({
    mutationFn: (acao: "confirmar" | "cancelar") => responder({ data: { token, acao } }),
    onSuccess: (r) => {
      toast.success(r.status === "cancelado" ? "Horário cancelado." : "Presença confirmada!");
      void queryClient.invalidateQueries({ queryKey: ["portal-agenda", token] });
    },
    onError: (e: Error) => toast.error(e.message || "Não foi possível registrar sua resposta."),
  });

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-sm text-center">
          <h1 className="text-lg font-semibold">Link indisponível</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Este link de agendamento não existe mais ou foi desativado. Fale com a empresa para
            confirmar seu horário.
          </p>
        </div>
      </main>
    );
  }

  const def = agendaStatusDef(data.status);

  return (
    <main className="mx-auto min-h-screen w-full max-w-lg px-4 py-8">
      <p className="text-sm text-muted-foreground">{data.empresa}</p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Seu horário</h1>

      <section className="mt-6 rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-base font-medium">{data.titulo}</p>
            {data.item ? (
              <p className="text-sm text-muted-foreground">{data.item}</p>
            ) : null}
          </div>
          <span className="shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium">
            {def.label}
          </span>
        </div>

        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Data</dt>
            <dd className="text-right font-medium">{dataLonga(data.inicio)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Término previsto</dt>
            <dd className="text-right font-medium">{hora(data.fim)}</dd>
          </div>
          {data.cliente ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Cliente</dt>
              <dd className="text-right font-medium">{data.cliente}</dd>
            </div>
          ) : null}
          {data.sinal_solicitado ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Sinal</dt>
              <dd className="text-right font-medium">
                {brl(data.sinal_valor)}{" "}
                <span className="text-muted-foreground">
                  ({data.sinal_status === "pago" ? "recebido" : "a combinar"})
                </span>
              </dd>
            </div>
          ) : null}
        </dl>

        {data.observacao ? (
          <p className="mt-4 rounded-lg bg-muted p-3 text-sm">{data.observacao}</p>
        ) : null}
      </section>

      {data.pode_confirmar || data.pode_cancelar ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {data.pode_confirmar ? (
            <Button
              size="lg"
              onClick={() => enviar.mutate("confirmar")}
              disabled={enviar.isPending}
            >
              <CalendarCheck className="size-4" />
              Confirmar presença
            </Button>
          ) : null}
          {data.pode_cancelar ? (
            <Button
              size="lg"
              variant="outline"
              onClick={() => enviar.mutate("cancelar")}
              disabled={enviar.isPending}
            >
              <CalendarX className="size-4" />
              Não poderei ir
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted-foreground">
          {data.limite_cancelamento_horas > 0 &&
          ["agendado", "confirmado"].includes(data.status)
            ? `O cancelamento pelo link é permitido até ${data.limite_cancelamento_horas} hora(s) antes. Fale com a empresa.`
            : "Este horário não precisa de nenhuma ação sua no momento."}
        </p>
      )}

      {data.telefone_empresa ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Dúvidas? Fale com a {data.empresa}: {data.telefone_empresa}
        </p>
      ) : null}
    </main>
  );
}
