// Reglas SEO de las páginas públicas de libro y editorial (docs/seo-libros-editoriales.md).
// Todo es puro y sin red: la misma función isBookIndexable decide robots, sitemap y JSON-LD.

export const BASE_URL = "https://librero-ia.ferova.com.co";
export const MIN_REVIEWS = 3;
export const MIN_BOOK_OWN_DESCRIPTION = 300;
export const MIN_EDITORIAL_DESCRIPTION = 200;
export const MIN_EDITORIAL_BOOKS = 3;
export const SITEMAP_BOOKS_PER_FILE = 5000;
export const ROBOTS_INDEX = "index,follow,max-image-preview:large";
export const ROBOTS_NOINDEX = "noindex,follow";

export interface PublicBook {
  id: string;
  slug: string;
  title: string;
  authors: string[];
  excerpt: string;
  own_description: string;
  cover_url: string | null;
  product_url: string | null;
  updated_at: string;
  editorial_slug: string;
  editorial_name: string;
  review_count: number;
  last_review_at: string | null;
}
export interface PublicReview {
  id: string;
  stars: number | null;
  review: string | null;
  tags: string[];
  spoiler?: boolean;
}

export const bookUrl = (slug: string) => `${BASE_URL}/libro/${slug}`;
export const editorialUrl = (slug: string) => `${BASE_URL}/editorial/${slug}`;
export const bookAuthor = (b: Pick<PublicBook, "authors">) => b.authors.filter(Boolean).join(", ");

export function isBookIndexable(b: Pick<PublicBook, "review_count" | "own_description">): boolean {
  return b.review_count >= MIN_REVIEWS || b.own_description.trim().length >= MIN_BOOK_OWN_DESCRIPTION;
}
export function isEditorialIndexable(description: string, indexableBooks: number): boolean {
  return description.trim().length >= MIN_EDITORIAL_DESCRIPTION && indexableBooks >= MIN_EDITORIAL_BOOKS;
}
export const robotsFor = (indexable: boolean) => (indexable ? ROBOTS_INDEX : ROBOTS_NOINDEX);

const truncate = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).trimEnd()}…`);

export function bookTitleTag(title: string, author: string): string {
  const long = `${title} de ${author} — reseñas y dónde leerlo | Lee con Koa`;
  if (long.length <= 60) return long;
  const short = `${title} — ${author} | Lee con Koa`;
  if (short.length <= 60) return short;
  const tail = ` — ${author} | Lee con Koa`;
  return `${truncate(title, Math.max(8, 60 - tail.length))}${tail}`;
}
export function bookDescriptionTag(title: string, author: string, reviews: number): string {
  const rev = reviews > 0 ? `${reviews} ${reviews === 1 ? "reseña" : "reseñas"} de lectores` : "reseñas de lectores";
  return `${title} de ${author}: de qué trata, ${rev} y a qué lectores les encaja. Guárdalo en tu estantería con Lee con Koa.`;
}
export const editorialTitleTag = (name: string) => truncate(`${name}: catálogo y libros | Lee con Koa`, 60);
export const editorialDescriptionTag = (name: string) =>
  `Libros publicados por ${name} y lo que opinan los lectores. Conoce su catálogo y guarda tus próximos libros en Lee con Koa.`;

// Extracto de la descripción de la editorial: máx. 300 caracteres o 2 frases (lo menor), sin cortar palabras.
export function makeExcerpt(text: string, max = 300): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const sentences = clean.match(/[^.!?…]+[.!?…]+(?=\s|$)|[^.!?…]+$/g) ?? [clean];
  let out = sentences.slice(0, 2).map((x) => x.trim()).join(" ");
  let cut = out.length < clean.length;
  if (out.length > max) {
    const slice = out.slice(0, max);
    const stop = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("! "), slice.lastIndexOf("? "));
    out = stop > 40 ? slice.slice(0, stop + 1) : slice.slice(0, Math.max(slice.lastIndexOf(" "), 1)).replace(/[\s,;:]+$/, "");
    cut = true;
  }
  return cut ? `${out.replace(/[.!?…\s,;:]+$/, "")}…` : out;
}

export function bookJsonLd(b: PublicBook, reviews: PublicReview[]) {
  const description = b.own_description.trim() || makeExcerpt(b.excerpt);
  const stars = reviews.filter((r) => typeof r.stars === "number" && r.stars >= 1 && r.stars <= 5);
  const shown = reviews.filter((r) => !r.spoiler && r.review && r.review.trim());
  const withRating = reviews.length >= MIN_REVIEWS && stars.length >= MIN_REVIEWS;
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Book",
    "@id": `${bookUrl(b.slug)}#book`,
    url: bookUrl(b.slug),
    name: b.title,
    inLanguage: "es",
    ...(bookAuthor(b) ? { author: { "@type": "Person", name: bookAuthor(b) } } : {}),
    publisher: { "@type": "Organization", name: b.editorial_name, url: editorialUrl(b.editorial_slug) },
    ...(b.cover_url ? { image: b.cover_url } : {}),
    ...(description ? { description } : {}),
  };
  if (withRating) {
    const avg = stars.reduce((s, r) => s + (r.stars as number), 0) / stars.length;
    ld.aggregateRating = { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: stars.length, bestRating: 5, worstRating: 1 };
    ld.review = shown
      .filter((r) => typeof r.stars === "number")
      .slice(0, 10)
      .map((r) => ({
        "@type": "Review",
        author: { "@type": "Person", name: "Lector de Lee con Koa" },
        reviewRating: { "@type": "Rating", ratingValue: r.stars, bestRating: 5, worstRating: 1 },
        reviewBody: (r.review as string).trim(),
      }));
  }
  return ld;
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })),
  };
}

export function editorialJsonLd(e: { slug: string; name: string; description: string; logo_url: string | null; store_url: string | null }, books: PublicBook[]) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${editorialUrl(e.slug)}#org`,
      name: e.name,
      url: editorialUrl(e.slug),
      ...(e.logo_url ? { logo: e.logo_url } : {}),
      ...(e.description.trim() ? { description: e.description.trim() } : {}),
      ...(e.store_url ? { sameAs: [e.store_url] } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: books.map((b, i) => ({ "@type": "ListItem", position: i + 1, url: bookUrl(b.slug) })),
    },
  ];
}
export const jsonLdScript = (data: unknown) => ({ type: "application/ld+json", children: JSON.stringify(data).replace(/</g, "\\u003c") });

// Botón de compra: pasa por /ir/{id}, que añade utm y redirige. Solo https; sin precio, sin cifras de descuento.
export function safeBuyUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}
export function buyRedirectUrl(raw: string, editorialSlug: string): string | null {
  const safe = safeBuyUrl(raw);
  if (!safe) return null;
  const u = new URL(safe);
  u.searchParams.set("utm_source", "leeconkoa");
  u.searchParams.set("utm_medium", "boton_compra");
  u.searchParams.set("utm_campaign", editorialSlug);
  return u.toString();
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export interface SitemapUrl { loc: string; lastmod?: string | null }
const iso = (d?: string | null) => (d && !Number.isNaN(Date.parse(d)) ? new Date(d).toISOString() : null);
export function urlsetXml(urls: SitemapUrl[]): string {
  const rows = urls.map((u) => `  <url>\n    <loc>${esc(u.loc)}</loc>${iso(u.lastmod) ? `\n    <lastmod>${iso(u.lastmod)}</lastmod>` : ""}\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</urlset>`;
}
export function sitemapIndexXml(locs: SitemapUrl[]): string {
  const rows = locs.map((u) => `  <sitemap>\n    <loc>${esc(u.loc)}</loc>${iso(u.lastmod) ? `\n    <lastmod>${iso(u.lastmod)}</lastmod>` : ""}\n  </sitemap>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join("\n")}\n</sitemapindex>`;
}
export const latest = (...d: (string | null | undefined)[]) =>
  d.filter((x): x is string => !!x && !Number.isNaN(Date.parse(x))).sort().pop() ?? null;
export const chunk = <T,>(a: T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, (i + 1) * n));
