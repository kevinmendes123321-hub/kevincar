import { Link } from "@tanstack/react-router";
import { Siren } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { listarChamados } from "@/lib/emergencia.functions";

export function EmergenciasButton() {
  const listar = useServerFn(listarChamados);
  const { data = [] } = useQuery({
    queryKey: ["chamados-emergencia"],
    queryFn: () => listar(),
    refetchInterval: 15000,
  });

  const pendentes = data.filter((c) =>
    ["aguardando_whatsapp", "aguardando_pagamento", "novo", "aceito", "a_caminho", "cheguei"].includes(c.status),
  ).length;


  return (
    <Link
      to="/emergencias"
      className="relative inline-flex min-h-10 items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 sm:min-h-9 sm:px-3"
    >
      <Siren className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">Emergências</span>
      {pendentes > 0 && (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
          {pendentes}
          <span className="sr-only"> chamados pendentes</span>
        </span>
      )}
    </Link>
  );
}
