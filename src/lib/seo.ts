import { MARCA, urlSite } from "@/lib/marca";

/** Domínio público da plataforma — centralizado em marca.ts. */
export const SITE_URL = MARCA.siteUrl;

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
  if (caminho) tags.push({ property: "og:url", content: urlSite(caminho) });
  return tags;
}

export const linkCanonico = (caminho: string) => [{ rel: "canonical", href: urlSite(caminho) }];
