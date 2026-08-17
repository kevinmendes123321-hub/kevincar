import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque | Barrão Auto Elétrica" },
      { name: "description", content: "Controle de peças, entradas e níveis mínimos na Barrão Auto Elétrica." },
      { property: "og:title", content: "Estoque | Barrão Auto Elétrica" },
      { property: "og:description", content: "Controle de peças, entradas e níveis mínimos." },
    ],
  }),
  component: () => <EmBreve title="Estoque" subtitle="Controle de peças, entradas e níveis mínimos" />,
});
