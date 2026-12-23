import { BASE_URL, SITEMAP_BOOKS_PER_FILE, bookUrl, chunk, editorialUrl, isBookIndexable, isEditorialIndexable, latest, sitemapIndexXml, urlsetXml, type PublicBook } from "@/lib/book-seo";
import { fetchCatalogIndex, fetchEditorials } from "@/lib/public-catalog";

const STATIC_PATHS = ["/", "/faq", "/privacidad", "/pro", "/blog/mejores-recomendadores-libros-ia", "/blog/libros-para-leer-en-vacaciones", "/blog/libros-para-regalar-en-navidad", "/blog/libros-de-fantasia-editorial-independiente-colombiana", "/blog/novela-negra-y-thriller-editorial-independiente-colombiana", "/auth", "/editoriales"];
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
    { loc: `${BASE_URL}/sitemap-estaticas.xml` },
    ...parts.map((p, i) => ({ loc: `${BASE_URL}/sitemap-libros-${i + 1}.xml`, lastmod: latest(...p.map((b) => b.updated_at)) })),
    ...(eds.urls.length ? [{ loc: `${BASE_URL}/sitemap-editoriales.xml`, lastmod: eds.lastmod }] : []),
  ]));
}
export const staticSitemap = () => xml(urlsetXml(STATIC_PATHS.map((p) => ({ loc: `${BASE_URL}${p}` }))));
export async function booksSitemap(n: number) {
  const parts = chunk(await indexableBooks(), SITEMAP_BOOKS_PER_FILE);
  const part = parts[n - 1];
  if (!Number.isInteger(n) || !part) return notFoundXml();
  return xml(urlsetXml(part.map((b) => ({ loc: bookUrl(b.slug), lastmod: b.updated_at }))));
}
export async function editorialsSitemapResponse() {
  return xml(urlsetXml((await editorialsSitemap()).urls));
}
