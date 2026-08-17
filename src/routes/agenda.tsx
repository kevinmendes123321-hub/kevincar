import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda | Kevin Car" },
      { name: "description", content: "Agendamento de serviços e distribuição por mecânico na Kevin Car." },
      { property: "og:title", content: "Agenda | Kevin Car" },
      { property: "og:description", content: "Agendamento de serviços e distribuição por mecânico." },
    ],
  }),
  component: () => <EmBreve title="Agenda" subtitle="Agendamento de serviços e distribuição por mecânico" />,
});
