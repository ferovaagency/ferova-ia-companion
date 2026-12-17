import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { PublicHeader } from "@/components/koa/UI";
import { PublicReviews, type PublicReview as ReviewRow } from "@/components/koa/PublicReviews";
import {
  bookAuthor, bookDescriptionTag, bookJsonLd, bookTitleTag, bookUrl, breadcrumbJsonLd, isBookIndexable,
  jsonLdScript, makeExcerpt, robotsFor, safeBuyUrl, BASE_URL,
} from "@/lib/book-seo";
import { fetchBookReviews, fetchCatalogIndex } from "@/lib/public-catalog";

export const Route = createFileRoute("/libro/$slug")({
  loader: async ({ params }) => {
    const [book] = await fetchCatalogIndex(undefined, params.slug.toLowerCase());
    if (!book) throw notFound();
    const [reviews, siblings] = await Promise.all([
      fetchBookReviews(book.title, book.authors[0] ?? "").catch(() => []),
      fetchCatalogIndex(book.editorial_slug).catch(() => []),
    ]);
    const related = siblings.filter((b) => b.id !== book.id && isBookIndexable(b)).slice(0, 6);
    return { book, reviews, related };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: "robots", content: "noindex,follow" }] };
    const { book, reviews } = loaderData;
    const indexable = isBookIndexable(book);
    const author = bookAuthor(book) || book.editorial_name;
    const description = bookDescriptionTag(book.title, author, book.review_count);
    const canonical = bookUrl(book.slug);
    const ld = [
      ...(indexable ? [bookJsonLd(book, reviews)] : []),
      breadcrumbJsonLd([{ name: "Inicio", url: BASE_URL }, { name: "Editoriales", url: `${BASE_URL}/editoriales` }, { name: book.title, url: canonical }]),
    ];
    return {
      meta: [
        { title: bookTitleTag(book.title, author) },
        { name: "description", content: description },
        { name: "robots", content: robotsFor(indexable) },
        { property: "og:title", content: `${book.title} — ${author}` },
        { property: "og:description", content: description },
        { property: "og:type", content: "book" },
        { property: "og:url", content: canonical },
        ...(book.cover_url ? [{ property: "og:image", content: book.cover_url }] : []),
        { name: "twitter:card", content: book.cover_url ? "summary_large_image" : "summary" },
      ],
      links: [{ rel: "canonical", href: canonical }],
      scripts: ld.map(jsonLdScript),
    };
  },
  notFoundComponent: () => (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-12 max-w-2xl text-center space-y-3">
        <h1>Libro no disponible</h1>
        <p className="koa-muted">Este libro no existe o su editorial lo retiró.</p>
        <Link to="/editoriales" className="koa-secondary">Ver editoriales</Link>
      </div>
    </main>
  ),
  component: BookPage,
});

function BookPage() {
  const { book, reviews, related } = Route.useLoaderData();
  const author = bookAuthor(book);
  const buy = safeBuyUrl(book.product_url);
  const extract = makeExcerpt(book.excerpt);
  return (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-10 max-w-3xl">
        <article className="adv-pebble space-y-6">
          <div className="flex flex-col sm:flex-row gap-6">
            {book.cover_url ? (
              <img src={book.cover_url} alt={`Portada de ${book.title}${author ? `, de ${author}` : ""}`} width={192} height={288} loading="eager" referrerPolicy="no-referrer" className="w-40 sm:w-48 h-auto aspect-[2/3] object-cover rounded-xl border border-border self-center sm:self-start bg-secondary" />
            ) : (
              <div aria-hidden className="w-40 sm:w-48 aspect-[2/3] rounded-xl bg-secondary grid place-items-center text-4xl font-bold self-center sm:self-start">{book.title.slice(0, 1).toUpperCase()}</div>
            )}
            <div className="min-w-0 space-y-2">
              <h1 className="break-words">{book.title}</h1>
              {author && <p className="text-lg koa-muted">{author}</p>}
              <p>
                Editorial: <Link to="/editorial/$slug" params={{ slug: book.editorial_slug }} className="underline">{book.editorial_name}</Link>
              </p>
              {buy && (
                <div className="pt-2 space-y-1">
                  <a href={`/ir/${book.id}`} target="_blank" rel="sponsored noopener" className="koa-button inline-flex items-center gap-2 min-h-11">
                    Comprar en {book.editorial_name} <ExternalLink size={16} aria-hidden />
                  </a>
                  <p className="text-sm koa-muted">Te lleva a la tienda de la editorial. Lee con Koa no vende ni distribuye ebooks.</p>
                </div>
              )}
            </div>
          </div>
          {book.own_description.trim() && (
            <section aria-labelledby="sobre-libro">
              <h2 id="sobre-libro">Sobre el libro</h2>
              <p className="whitespace-pre-wrap break-words mt-2">{book.own_description}</p>
            </section>
          )}
          {extract && (
            <blockquote className="border-l-4 border-primary pl-4 space-y-1">
              <p className="break-words">{extract}</p>
              <footer className="text-sm koa-muted">Según <Link to="/editorial/$slug" params={{ slug: book.editorial_slug }} className="underline">{book.editorial_name}</Link></footer>
            </blockquote>
          )}
          <PublicReviews title={book.title} author={book.authors[0] ?? ""} initial={reviews as unknown as ReviewRow[]} />
          <section aria-labelledby="koa-cta" className="border-t border-border pt-6">
            <h2 id="koa-cta">Léelo con Koa</h2>
            <p className="koa-muted my-2">Guarda este libro en tu estantería, sigue tu avance y anota lo que sientes mientras lo lees.</p>
            <Link to="/auth" className="koa-button inline-flex min-h-11 items-center">Empezar gratis</Link>
          </section>
          {related.length > 0 && (
            <section aria-labelledby="mas-editorial">
              <h2 id="mas-editorial">Más de {book.editorial_name}</h2>
              <ul className="mt-2 space-y-1">
                {related.map((r) => (
                  <li key={r.id}><Link to="/libro/$slug" params={{ slug: r.slug }} className="underline">{r.title}</Link>{r.authors[0] ? ` — ${r.authors[0]}` : ""}</li>
                ))}
              </ul>
            </section>
          )}
        </article>
      </div>
    </main>
  );
}
