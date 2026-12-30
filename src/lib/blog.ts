import { BASE_URL } from "@/lib/book-seo";

export type BlogPostMeta = {
  slug: string;
  title: string;
  description: string;
  datePublished: string;
};

/** Orden: el más reciente primero. Al publicar un artículo nuevo, agrégalo aquí y en STATIC_PATHS de sitemaps.ts. */
export const BLOG_POSTS: BlogPostMeta[] = [
  {
    slug: "libros-de-fantasia-editorial-independiente-colombiana",
    title: "Libros de fantasía de una editorial independiente colombiana",
    description:
      "Lista de libros de fantasía, ciencia ficción y fantasía oscura del catálogo de Calixta Editores, y cómo pedirle tu próxima lectura a Koa.",
    datePublished: "2026-12-17T16:00:00-05:00",
  },
  {
    slug: "novela-negra-y-thriller-editorial-independiente-colombiana",
    title: "Novela negra y thriller de una editorial independiente",
    description:
      "Libros de misterio, novela negra, crimen y thriller psicológico de la línea Ágatha de Calixta Editores, y cómo pedirle tu lista a Koa.",
    datePublished: "2026-12-17T12:00:00-05:00",
  },
  {
    slug: "libros-para-leer-en-vacaciones",
    title: "Libros para leer en vacaciones según tu tiempo libre",
    description:
      "¿Tienes 20 minutos, una hora o la tarde entera? Ideas de libros para leer en vacaciones según el tiempo que tienes, y cómo pedirle tu lista a Koa.",
    datePublished: "2026-12-15T12:00:00-05:00",
  },
  {
    slug: "mejores-recomendadores-libros-ia",
    title: "Mejores recomendadores de libros con IA (guía 2026)",
    description:
      "Comparamos los mejores recomendadores de libros con IA: el Oráculo de Lee con Koa frente a ChatGPT, Goodreads y otras herramientas.",
    datePublished: "2026-06-12T12:00:00Z",
  },
];

export const BLOG_URL = `${BASE_URL}/blog`;
export const postUrl = (slug: string) => `${BLOG_URL}/${slug}`;

const breadcrumb = (items: { name: string; url: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
});

/** Plantilla de head para un artículo: title/meta, canonical, JSON-LD Article y BreadcrumbList. */
export function blogPostHead(post: BlogPostMeta) {
  const url = postUrl(post.slug);
  return {
    meta: [
      { title: post.title },
      { name: "description", content: post.description },
      { property: "og:title", content: post.title },
      { property: "og:description", content: post.description },
      { property: "og:url", content: url },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.description,
          mainEntityOfPage: url,
          inLanguage: "es-CO",
          datePublished: post.datePublished,
          author: { "@type": "Organization", name: "Lee con Koa" },
          publisher: {
            "@type": "Organization",
            name: "Lee con Koa",
            logo: { "@type": "ImageObject", url: `${BASE_URL}/koa/logo.webp` },
          },
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify(
          breadcrumb([
            { name: "Inicio", url: `${BASE_URL}/` },
            { name: "Blog", url: BLOG_URL },
            { name: post.title, url },
          ]),
        ),
      },
    ],
  };
}

export function blogIndexHead() {
  const title = "Blog de Lee con Koa: guías de lectura y recomendaciones";
  const description =
    "Guías de lectura, listas por género y comparativas de recomendadores de libros con IA, del equipo de Lee con Koa.";
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: BLOG_URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: BLOG_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(
          breadcrumb([
            { name: "Inicio", url: `${BASE_URL}/` },
            { name: "Blog", url: BLOG_URL },
          ]),
        ),
      },
    ],
  };
}
