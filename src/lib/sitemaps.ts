import { BASE_URL, SITEMAP_BOOKS_PER_FILE, bookUrl, chunk, editorialUrl, isBookIndexable, isEditorialIndexable, latest, sitemapIndexXml, urlsetXml, type PublicBook } from "@/lib/book-seo";
import { fetchCatalogIndex, fetchEditorials } from "@/lib/public-catalog";

// lastmod = fecha del último cambio real de cada página (git). /auth no va: es login, sin valor de búsqueda.
const STATIC_PAGES: { path: string; lastmod: string }[] = [
  { path: "/", lastmod: "2026-12-28" },
  { path: "/faq", lastmod: "2026-11-30" },
  { path: "/privacidad", lastmod: "2026-12-29" },
  { path: "/pro", lastmod: "2026-11-30" },
  { path: "/blog/mejores-recomendadores-libros-ia", lastmod: "2026-11-30" },
  { path: "/blog/libros-para-leer-en-vacaciones", lastmod: "2026-12-15" },
  { path: "/blog/libros-para-regalar-en-navidad", lastmod: "2026-12-23" },
  { path: "/blog/libros-de-fantasia-editorial-independiente-colombiana", lastmod: "2026-12-17" },
  { path: "/blog/novela-negra-y-thriller-editorial-independiente-colombiana", lastmod: "2026-12-17" },
];
export const xml = (body: string) => new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
export const notFoundXml = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=300" } });

async function indexableBooks(): Promise<PublicBook[]> {
  const all = await fetchCatalogIndex().catch(() => []);
  return all.filter(isBookIndexable).sort((a, b) => a.slug.localeCompare(b.slug));
}
export async function editorialsSitemap() {
  const [eds, books] = await Promise.all([fetchEditorials().catch(() => []), indexableBooks()]);
  const urls = eds.filter((e) => isEditorialIndexable(e.description, books.filter((b) => b.editorial_slug === e.slug).length))
    .map((e) => ({ loc: editorialUrl(e.slug), lastmod: latest(...books.filter((b) => b.editorial_slug === e.slug).map((b) => b.updated_at)) }));
  return { urls, lastmod: latest(...urls.map((u) => u.lastmod)) };
}
export async function sitemapIndex() {
  const [books, eds] = await Promise.all([indexableBooks(), editorialsSitemap()]);
  const parts = chunk(books, SITEMAP_BOOKS_PER_FILE);
  return xml(sitemapIndexXml([
    { loc: `${BASE_URL}/sitemap-estaticas.xml`, lastmod: latest(...STATIC_PAGES.map((p) => p.lastmod)) },
    ...parts.map((p, i) => ({ loc: `${BASE_URL}/sitemap-libros-${i + 1}.xml`, lastmod: latest(...p.map((b) => b.updated_at)) })),
    ...(eds.urls.length ? [{ loc: `${BASE_URL}/sitemap-editoriales.xml`, lastmod: eds.lastmod }] : []),
  ]));
}
export async function staticSitemap() {
  // /editoriales solo entra cuando ya hay editoriales publicadas (mientras esté vacía lleva noindex).
  const eds = await fetchEditorials().catch(() => []);
  const pages = eds.length ? [...STATIC_PAGES, { path: "/editoriales", lastmod: latest(...(await editorialsSitemap()).urls.map((u) => u.lastmod)) ?? STATIC_PAGES[0].lastmod }] : STATIC_PAGES;
  return xml(urlsetXml(pages.map((p) => ({ loc: `${BASE_URL}${p.path}`, lastmod: p.lastmod }))));
}
export async function booksSitemap(n: number) {
  const parts = chunk(await indexableBooks(), SITEMAP_BOOKS_PER_FILE);
  const part = parts[n - 1];
  if (!Number.isInteger(n) || !part) return notFoundXml();
  return xml(urlsetXml(part.map((b) => ({ loc: bookUrl(b.slug), lastmod: b.updated_at }))));
}
export async function editorialsSitemapResponse() {
  return xml(urlsetXml((await editorialsSitemap()).urls));
}
