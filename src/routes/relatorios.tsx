import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/relatorios")({
  head: () => ({
    meta: [
      { title: "Relatórios | Barrão Auto Elétrica" },
      { name: "description", content: "Relatórios financeiros e indicadores da oficina na Barrão Auto Elétrica." },
      { property: "og:title", content: "Relatórios | Barrão Auto Elétrica" },
      { property: "og:description", content: "Relatórios financeiros e indicadores da oficina." },
    ],
  }),
  component: () => <EmBreve title="Relatórios" subtitle="Relatórios financeiros e indicadores da oficina" />,
});
