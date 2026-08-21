import { createFileRoute } from "@tanstack/react-router";
import { RecursoGate } from "@/components/recurso-gate";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda | Gestor Pro" },
      { name: "description", content: "Agendamento de serviços e distribuição por mecânico no Gestor Pro." },
      { property: "og:title", content: "Agenda | Gestor Pro" },
      { property: "og:description", content: "Agendamento de serviços e distribuição por mecânico." },
    ],
  }),
  component: () => (
    <RecursoGate feature="agenda">
      <EmBreve title="Agenda" subtitle="Agendamento de serviços e distribuição por mecânico" />
    </RecursoGate>
  ),
});
