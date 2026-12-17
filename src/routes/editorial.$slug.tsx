import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { PublicHeader } from "@/components/koa/UI";
import {
  BASE_URL, breadcrumbJsonLd, editorialDescriptionTag, editorialJsonLd, editorialTitleTag, editorialUrl, isBookIndexable,
  isEditorialIndexable, jsonLdScript, robotsFor,
} from "@/lib/book-seo";
import { fetchCatalogIndex, fetchEditorial } from "@/lib/public-catalog";

export const Route = createFileRoute("/editorial/$slug")({
  loader: async ({ params }) => {
    const editorial = await fetchEditorial(params.slug);
    if (!editorial) throw notFound();
    const books = await fetchCatalogIndex(editorial.slug).catch(() => []);
    return { editorial, books };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: "robots", content: "noindex,follow" }] };
    const { editorial, books } = loaderData;
    const listed = books.filter(isBookIndexable);
    const indexable = isEditorialIndexable(editorial.description, listed.length);
    const canonical = editorialUrl(editorial.slug);
    const description = editorialDescriptionTag(editorial.name);
    const ld = [
      ...(indexable ? editorialJsonLd(editorial, listed) : []),
      breadcrumbJsonLd([{ name: "Inicio", url: BASE_URL }, { name: "Editoriales", url: `${BASE_URL}/editoriales` }, { name: editorial.name, url: canonical }]),
    ];
    return {
      meta: [
        { title: editorialTitleTag(editorial.name) },
        { name: "description", content: description },
        { name: "robots", content: robotsFor(indexable) },
        { property: "og:title", content: editorial.name },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        ...(editorial.logo_url ? [{ property: "og:image", content: editorial.logo_url }] : []),
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: ld.map(jsonLdScript),
    };
  },
  notFoundComponent: () => (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-12 max-w-2xl text-center space-y-3">
        <h1>Editorial no disponible</h1>
        <p className="koa-muted">Este perfil no existe o aún no está verificado.</p>
        <Link to="/editoriales" className="koa-secondary">Ver editoriales</Link>
      </div>
    </main>
  ),
  component: EditorialPage,
});

function EditorialPage() {
  const { editorial: data, books } = Route.useLoaderData();
  return (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-12 max-w-3xl">
        <article className="adv-pebble space-y-6 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {data.logo_url ? (
              <img src={data.logo_url} alt={`Logo de ${data.name}`} width={96} height={96} loading="eager" referrerPolicy="no-referrer" className="w-24 h-24 rounded-2xl object-contain bg-white border border-border" />
            ) : (
              <div aria-hidden className="w-24 h-24 rounded-2xl bg-secondary grid place-items-center text-3xl font-bold">{data.name.slice(0, 1).toUpperCase()}</div>
            )}
            <div className="min-w-0">
              <h1 className="break-words">{data.name}</h1>
              <p className="inline-flex items-center gap-1.5 text-sm text-primary mt-1"><BadgeCheck size={16} aria-hidden /> Editorial verificada</p>
            </div>
          </div>
          {data.description && <p className="koa-muted whitespace-pre-wrap break-words">{data.description}</p>}
          {data.store_url && (
            <a href={data.store_url} target="_blank" rel="noopener noreferrer nofollow" className="koa-button inline-flex items-center gap-2 min-h-11">
              Ver su tienda <ExternalLink size={16} aria-hidden />
            </a>
          )}
          <section aria-labelledby="catalogo" className="text-left">
            <h2 id="catalogo">Libros</h2>
            {books.length === 0 ? (
              <p className="koa-muted mt-2">Esta editorial aún no ha publicado libros aquí.</p>
            ) : (
              <ul className="mt-3 grid gap-4 sm:grid-cols-2">
                {books.map((b) => (
                  <li key={b.id} className="flex gap-3 items-start">
                    {b.cover_url ? (
                      <img src={b.cover_url} alt={`Portada de ${b.title}${b.authors[0] ? `, de ${b.authors[0]}` : ""}`} width={64} height={96} loading="lazy" referrerPolicy="no-referrer" className="w-16 h-24 object-cover rounded-lg border border-border bg-secondary shrink-0" />
                    ) : (
                      <div aria-hidden className="w-16 h-24 rounded-lg bg-secondary grid place-items-center font-bold shrink-0">{b.title.slice(0, 1).toUpperCase()}</div>
                    )}
                    <div className="min-w-0">
                      <Link to="/libro/$slug" params={{ slug: b.slug }} className="underline font-medium break-words">{b.title}</Link>
                      {b.authors[0] && <p className="text-sm koa-muted break-words">{b.authors.join(", ")}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
      </div>
    </main>
  );
}
