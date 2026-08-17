import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/ordens")({
  head: () => ({
    meta: [
      { title: "Ordens de serviço | Barrão Auto Elétrica" },
      { name: "description", content: "Abertura, acompanhamento e emissão de PDF das ordens na Barrão Auto Elétrica." },
      { property: "og:title", content: "Ordens de serviço | Barrão Auto Elétrica" },
      { property: "og:description", content: "Abertura, acompanhamento e emissão de PDF das ordens." },
    ],
  }),
  component: () => <EmBreve title="Ordens de serviço" subtitle="Abertura, acompanhamento e emissão de PDF das ordens" />,
});
