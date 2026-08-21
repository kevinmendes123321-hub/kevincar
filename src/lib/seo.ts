import { MARCA } from "@/lib/marca";

export const SITE_URL = "https://kevincar.lovable.app";

type MetaTag = Record<string, string>;

/**
 * Gera title/description/og de uma página com o padrão da plataforma.
 */
export function metaPagina(titulo: string, descricao: string, caminho?: string): MetaTag[] {
  const completo = `${titulo} | ${MARCA.nome}`;
  const tags: MetaTag[] = [
    { title: completo },
    { name: "description", content: descricao },
    { property: "og:title", content: completo },
    { property: "og:description", content: descricao },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: completo },
    { name: "twitter:description", content: descricao },
  ];
  if (caminho) tags.push({ property: "og:url", content: `${SITE_URL}${caminho}` });
  return tags;
}

export const linkCanonico = (caminho: string) => [
  { rel: "canonical", href: `${SITE_URL}${caminho}` },
];
