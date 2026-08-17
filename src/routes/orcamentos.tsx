import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/orcamentos")({
  head: () => ({
    meta: [
      { title: "Orçamentos | Kevin Car" },
      { name: "description", content: "Propostas de serviço e aprovação do cliente na Kevin Car." },
      { property: "og:title", content: "Orçamentos | Kevin Car" },
      { property: "og:description", content: "Propostas de serviço e aprovação do cliente." },
    ],
  }),
  component: () => <EmBreve title="Orçamentos" subtitle="Propostas de serviço e aprovação do cliente" />,
});
