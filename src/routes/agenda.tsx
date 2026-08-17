import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/agenda")({
  head: () => ({
    meta: [
      { title: "Agenda | Barrão Auto Elétrica" },
      { name: "description", content: "Agendamento de serviços e distribuição por mecânico na Barrão Auto Elétrica." },
      { property: "og:title", content: "Agenda | Barrão Auto Elétrica" },
      { property: "og:description", content: "Agendamento de serviços e distribuição por mecânico." },
    ],
  }),
  component: () => <EmBreve title="Agenda" subtitle="Agendamento de serviços e distribuição por mecânico" />,
});
