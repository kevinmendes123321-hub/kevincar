import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/orcamentos")({
  head: () => ({
    meta: [
      { title: "Orçamentos | Barrão Auto Elétrica" },
      { name: "description", content: "Propostas de serviço e aprovação do cliente na Barrão Auto Elétrica." },
      { property: "og:title", content: "Orçamentos | Barrão Auto Elétrica" },
      { property: "og:description", content: "Propostas de serviço e aprovação do cliente." },
    ],
  }),
  component: () => <EmBreve title="Orçamentos" subtitle="Propostas de serviço e aprovação do cliente" />,
});
