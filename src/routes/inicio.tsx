import { createFileRoute } from "@tanstack/react-router";

import { PaginaVendas } from "@/components/marketing/pagina-vendas";
import { MARCA, urlSite } from "@/lib/marca";
import { linkCanonico, metaPagina } from "@/lib/seo";
import { PLANOS_VENDA, TESTE_DIAS } from "@/lib/vendas";

const TITULO = "Sistema de gestão para negócios de serviços";
const DESCRICAO = `Clientes, ordens de serviço, financeiro, equipe e estoque em um só lugar. Teste o ${MARCA.nome} grátis por ${TESTE_DIAS} dias, sem cartão de crédito.`;

export const Route = createFileRoute("/inicio")({
  head: () => ({
    meta: metaPagina(TITULO, DESCRICAO, "/inicio"),
    links: linkCanonico("/inicio"),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: MARCA.nome,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: urlSite("/inicio"),
          description: DESCRICAO,
          offers: PLANOS_VENDA.map((p) => ({
            "@type": "Offer",
            name: p.nome,
            price: p.preco.toFixed(2),
            priceCurrency: "BRL",
          })),
        }),
      },
    ],
  }),
  component: PaginaVendas,
});
