import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/mecanicos")({
  head: () => ({
    meta: [
      { title: "Mecânicos | Barrão Auto Elétrica" },
      { name: "description", content: "Cadastro da equipe e controle de produtividade na Barrão Auto Elétrica." },
      { property: "og:title", content: "Mecânicos | Barrão Auto Elétrica" },
      { property: "og:description", content: "Cadastro da equipe e controle de produtividade." },
    ],
  }),
  component: () => <EmBreve title="Mecânicos" subtitle="Cadastro da equipe e controle de produtividade" />,
});
