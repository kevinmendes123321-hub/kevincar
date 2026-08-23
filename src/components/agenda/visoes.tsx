import { Ban, Clock } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { agendaStatusDef } from "@/lib/agenda-status";
import {
  diaISO,
  duracaoMin,
  horaLocal,
  limitesDoMes,
  rotuloMotivo,
  somarDias,
  type Agendamento,
  type Bloqueio,
} from "@/lib/agenda";
import { DIAS_SEMANA } from "@/lib/expediente";

type Descrever = (a: Agendamento) => { titulo: string; detalhe: string };

const diaDoISO = (iso: string) => diaISO(new Date(iso));

export function AgendaSemana({
  dias,
  agendamentos,
  bloqueios,
  diaAtual,
  descrever,
  onSelecionarDia,
  onAbrir,
}: {
  dias: string[];
  agendamentos: Agendamento[];
  bloqueios: Bloqueio[];
  diaAtual: string;
  descrever: Descrever;
  onSelecionarDia: (dia: string) => void;
  onAbrir: (a: Agendamento) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
      {dias.map((d) => {
        const doDia = agendamentos.filter((a) => diaDoISO(a.inicio) === d);
        const bloqueiosDoDia = bloqueios.filter((b) => diaDoISO(b.inicio) === d);
        const semana = new Date(`${d}T12:00:00`).getDay();
        return (
          <Card
            key={d}
            className={cn(
              "min-h-[140px] cursor-pointer transition-colors",
              d === diaAtual && "border-primary",
            )}
            onClick={() => onSelecionarDia(d)}
          >
            <CardContent className="space-y-2 p-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase text-muted-foreground">
                  {DIAS_SEMANA[semana]?.curto}
                </span>
                <span className="text-sm font-bold">{d.slice(8, 10)}</span>
              </div>

              {bloqueiosDoDia.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-1 rounded-md bg-destructive/10 px-2 py-1 text-[11px] text-destructive"
                >
                  <Ban className="h-3 w-3 shrink-0" />
                  <span className="truncate">{rotuloMotivo(b.motivo)}</span>
                </div>
              ))}

              {doDia.length === 0 && bloqueiosDoDia.length === 0 && (
                <p className="text-xs text-muted-foreground">Sem agendamentos</p>
              )}

              {doDia.map((a) => {
                const def = agendaStatusDef(a.status);
                const info = descrever(a);
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAbrir(a);
                    }}
                    className="w-full rounded-md border border-border/60 bg-card px-2 py-1.5 text-left transition-colors hover:bg-muted"
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold">{horaLocal(a.inicio)}</span>
                      <span className={cn("rounded-full px-1.5 text-[10px] font-semibold", def.classe)}>
                        {def.label}
                      </span>
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {info.titulo}
                    </span>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export function AgendaMes({
  dia,
  agendamentos,
  bloqueios,
  onSelecionarDia,
}: {
  dia: string;
  agendamentos: Agendamento[];
  bloqueios: Bloqueio[];
  onSelecionarDia: (dia: string) => void;
}) {
  const { primeiro, ultimo } = limitesDoMes(dia);
  const inicioGrade = somarDias(primeiro, -new Date(`${primeiro}T12:00:00`).getDay());
  const fimSemana = 6 - new Date(`${ultimo}T12:00:00`).getDay();
  const fimGrade = somarDias(ultimo, fimSemana);
  const total =
    Math.round(
      (new Date(`${fimGrade}T12:00:00`).getTime() - new Date(`${inicioGrade}T12:00:00`).getTime()) /
        86_400_000,
    ) + 1;
  const celulas = Array.from({ length: total }, (_, i) => somarDias(inicioGrade, i));
  const mesAtual = primeiro.slice(0, 7);

  return (
    <Card>
      <CardContent className="p-3">
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-muted-foreground">
          {DIAS_SEMANA.map((d) => (
            <span key={d.valor} className="py-1">
              <span className="hidden sm:inline">{d.curto}</span>
              <span className="sm:hidden">{d.curto.slice(0, 1)}</span>
            </span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {celulas.map((d) => {
            const doDia = agendamentos.filter((a) => diaDoISO(a.inicio) === d);
            const bloqueado = bloqueios.some((b) => diaDoISO(b.inicio) === d);
            const foraDoMes = d.slice(0, 7) !== mesAtual;
            return (
              <button
                key={d}
                type="button"
                onClick={() => onSelecionarDia(d)}
                className={cn(
                  "flex min-h-[62px] flex-col items-start rounded-md border border-border/60 p-1.5 text-left transition-colors hover:bg-muted",
                  foraDoMes && "opacity-40",
                  d === dia && "border-primary bg-primary/5",
                )}
              >
                <span className="text-xs font-semibold">{d.slice(8, 10)}</span>
                {bloqueado && <Ban className="h-3 w-3 text-destructive" />}
                {doDia.length > 0 && (
                  <span className="mt-auto inline-flex items-center gap-1 rounded-full bg-primary/15 px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] font-semibold text-primary">
                    <Clock className="h-2 w-2 sm:h-2.5 sm:w-2.5" />
                    {doDia.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export function ListaBloqueios({
  bloqueios,
  nomeResponsavel,
  podeEditar,
  onRemover,
}: {
  bloqueios: Bloqueio[];
  nomeResponsavel: (id: string | null) => string;
  podeEditar: boolean;
  onRemover: (id: string) => void;
}) {
  if (bloqueios.length === 0) return null;
  return (
    <div className="space-y-2">
      {bloqueios.map((b) => (
        <Card key={b.id} className="border-destructive/40">
          <CardContent className="flex flex-wrap items-center gap-3 p-3">
            <Ban className="h-4 w-4 text-destructive" />
            <div className="min-w-[160px] flex-1">
              <p className="text-sm font-semibold">
                {rotuloMotivo(b.motivo)} · {horaLocal(b.inicio)} às {horaLocal(b.fim)}
              </p>
              <p className="text-xs text-muted-foreground">
                {nomeResponsavel(b.responsavel_id)}
                {b.descricao ? ` · ${b.descricao}` : ""} · {duracaoMin(b.inicio, b.fim)} min
              </p>
            </div>
            {podeEditar && (
              <button
                type="button"
                onClick={() => onRemover(b.id)}
                className="text-xs font-semibold text-destructive underline-offset-2 hover:underline"
              >
                Remover
              </button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
