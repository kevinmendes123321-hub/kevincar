import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/relatorios")({
  head: () => ({
    meta: [
      { title: "Relatórios | Kevin Car" },
      { name: "description", content: "Relatórios financeiros e indicadores da oficina na Kevin Car." },
      { property: "og:title", content: "Relatórios | Kevin Car" },
      { property: "og:description", content: "Relatórios financeiros e indicadores da oficina." },
    ],
  }),
  component: () => <EmBreve title="Relatórios" subtitle="Relatórios financeiros e indicadores da oficina" />,
});
