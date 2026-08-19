import { Link } from "@tanstack/react-router";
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
      className="relative rounded-md border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/20"
    >
      🚨 Emergências
      {pendentes > 0 && (
        <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
          {pendentes}
        </span>
      )}
    </Link>
  );
}
