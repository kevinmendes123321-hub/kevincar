import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/estoque")({
  head: () => ({
    meta: [
      { title: "Estoque | Kevin Car" },
      { name: "description", content: "Controle de peças, entradas e níveis mínimos na Kevin Car." },
      { property: "og:title", content: "Estoque | Kevin Car" },
      { property: "og:description", content: "Controle de peças, entradas e níveis mínimos." },
    ],
  }),
  component: () => <EmBreve title="Estoque" subtitle="Controle de peças, entradas e níveis mínimos" />,
});
