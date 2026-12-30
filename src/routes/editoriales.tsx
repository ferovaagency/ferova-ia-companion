import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicHeader } from "@/components/koa/UI";
import { BASE_URL, breadcrumbJsonLd, isBookIndexable, isEditorialIndexable, jsonLdScript } from "@/lib/book-seo";
import { fetchCatalogIndex, fetchEditorials } from "@/lib/public-catalog";

export const Route = createFileRoute("/editoriales")({
  loader: async () => {
    const [editorials, books] = await Promise.all([fetchEditorials(), fetchCatalogIndex().catch(() => [])]);
    const counts = new Map<string, number>();
    for (const b of books) if (isBookIndexable(b)) counts.set(b.editorial_slug, (counts.get(b.editorial_slug) ?? 0) + 1);
    const total = new Map<string, number>();
    for (const b of books) total.set(b.editorial_slug, (total.get(b.editorial_slug) ?? 0) + 1);
    return { editorials: editorials.map((e) => ({ ...e, books: total.get(e.slug) ?? 0, indexable: isEditorialIndexable(e.description, counts.get(e.slug) ?? 0) })) };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: "Editoriales y su catálogo | Lee con Koa" },
      { name: "description", content: "Editoriales verificadas en Lee con Koa: su catálogo de libros y lo que opinan los lectores. Guarda tus próximos libros en tu estantería." },
      { name: "robots", content: loaderData && loaderData.editorials.length === 0 ? "noindex,follow" : "index,follow,max-image-preview:large" },
      { property: "og:title", content: "Editoriales y su catálogo" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${BASE_URL}/editoriales` }],
    scripts: [jsonLdScript(breadcrumbJsonLd([{ name: "Inicio", url: BASE_URL }, { name: "Editoriales", url: `${BASE_URL}/editoriales` }]))],
  }),
  component: EditorialsPage,
});

function EditorialsPage() {
  const { editorials } = Route.useLoaderData();
  return (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-12 max-w-3xl space-y-6">
        <h1>Editoriales</h1>
        <p className="koa-muted">Editoriales verificadas y los libros que muestran en Lee con Koa.</p>
        {editorials.length === 0 ? (
          <p className="koa-muted">Aún no hay editoriales publicadas.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {editorials.map((e) => (
              <li key={e.slug} className="adv-pebble flex items-center gap-3">
                {e.logo_url ? (
                  <img src={e.logo_url} alt={`Logo de ${e.name}`} width={48} height={48} loading="lazy" referrerPolicy="no-referrer" className="w-12 h-12 rounded-xl object-contain bg-white border border-border shrink-0" />
                ) : (
                  <div aria-hidden className="w-12 h-12 rounded-xl bg-secondary grid place-items-center font-bold shrink-0">{e.name.slice(0, 1).toUpperCase()}</div>
                )}
                <div className="min-w-0">
                  <Link to="/editorial/$slug" params={{ slug: e.slug }} className="underline font-medium break-words">{e.name}</Link>
                  <p className="text-sm koa-muted">{e.books} {e.books === 1 ? "libro" : "libros"}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
