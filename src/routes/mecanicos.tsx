import { createFileRoute } from "@tanstack/react-router";

import { EmBreve } from "@/components/em-breve";

export const Route = createFileRoute("/mecanicos")({
  head: () => ({
    meta: [
      { title: "Mecânicos | Kevin Car" },
      { name: "description", content: "Cadastro da equipe e controle de produtividade na Kevin Car." },
      { property: "og:title", content: "Mecânicos | Kevin Car" },
      { property: "og:description", content: "Cadastro da equipe e controle de produtividade." },
    ],
  }),
  component: () => <EmBreve title="Mecânicos" subtitle="Cadastro da equipe e controle de produtividade" />,
});
