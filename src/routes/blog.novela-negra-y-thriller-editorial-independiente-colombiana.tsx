import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/koa/UI";

const POST_URL =
  "https://librero-ia.ferova.com.co/blog/novela-negra-y-thriller-editorial-independiente-colombiana";
const TITLE = "Novela negra y thriller de una editorial independiente";
const DESCRIPTION =
  "Libros de misterio, novela negra, crimen y thriller psicológico de la línea Ágatha de Calixta Editores, editorial independiente colombiana, y cómo pedirle tu lista a Koa.";
const PUBLISHER_URL = "https://calixtaeditores.com";

// Datos tomados del catálogo público de Calixta Editores (calixtaeditores.com/catalogo), consultado el 17-dic-2026.
// Solo título, autor y línea editorial. Sin precios, sin reseñas ni conteos inventados.
const BOOKS: { title: string; author: string; note?: string }[] = [
  {
    title: "Los secretos del acta",
    author: "Amílcar Gotti",
    note: "En la línea Ágatha de Calixta (misterio, novela negra, crimen y thriller psicológico).",
  },
  {
    title: "Los muertos no callan",
    author: "Guillermo J. Mejía",
    note: "En la línea Ágatha de Calixta (misterio, novela negra, crimen y thriller psicológico).",
  },
  {
    title: "Cicuta y sangre azul",
    author: "Laura Caipa",
    note: "En la línea Ágatha de Calixta (misterio, novela negra, crimen y thriller psicológico).",
  },
  {
    title: "Los guardianes del miedo",
    author: "Luis Gonzalo Guzmán Gumucio",
    note: "En la línea Ágatha de Calixta (misterio, novela negra, crimen y thriller psicológico).",
  },
  {
    title: "El silencio de la escafandra",
    author: "Gustavo Devoz",
    note: "En la línea Ágatha de Calixta (misterio, novela negra, crimen y thriller psicológico). Figuraba en preventa al 17-dic-2026.",
  },
];

const FAQ = [
  {
    q: "¿Qué es la línea Ágatha?",
    a: "Es la línea de Calixta Editores dedicada a misterio, novela negra, crimen y thriller psicológico, según su catálogo.",
  },
  {
    q: "¿Todos los autores son colombianos?",
    a: "No lo verificamos. La editorial es colombiana; la nacionalidad de cada autor no consta en el catálogo que consultamos.",
  },
  {
    q: "¿Koa vende estos libros?",
    a: "No. Lee con Koa es un recomendador y una estantería: no vende ni distribuye libros. Para comprarlos, ve al sitio de la editorial.",
  },
  {
    q: "¿Cuántas recomendaciones gratis da Koa?",
    a: "El plan gratis incluye 3 consultas al Oráculo al mes. Con Lee con Koa Pro no tienes ese límite.",
  },
];

export const Route = createFileRoute(
  "/blog/novela-negra-y-thriller-editorial-independiente-colombiana",
)({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: POST_URL },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: POST_URL }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: TITLE,
          description: DESCRIPTION,
          mainEntityOfPage: POST_URL,
          inLanguage: "es-CO",
          author: { "@type": "Organization", name: "Lee con Koa" },
          publisher: {
            "@type": "Organization",
            name: "Lee con Koa",
            logo: { "@type": "ImageObject", url: "https://librero-ia.ferova.com.co/koa/logo.webp" },
          },
          datePublished: "2026-12-17T16:00:00-05:00",
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: TITLE,
          itemListElement: BOOKS.map((b, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "Book",
              name: b.title,
              author: { "@type": "Person", name: b.author },
              publisher: { "@type": "Organization", name: "Calixta Editores", url: PUBLISHER_URL },
              inLanguage: "es",
            },
          })),
        }),
      },
    ],
  }),
  component: BlogPage,
});

function BlogPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader active="blog" />

      <main className="max-w-3xl mx-auto px-6 py-12">
        <article className="prose prose-invert max-w-none">
          <span className="font-mono-label text-accent uppercase tracking-wider text-xs">
            Guías de lectura
          </span>
          <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-6">
            Novela negra y thriller de una editorial independiente colombiana
          </h1>

          <p className="text-lg text-muted-foreground leading-relaxed mb-6">
            Más allá de los lanzamientos de las grandes editoriales, también hay misterio y novela
            negra en las independientes. Esta lista sale de la línea Ágatha de Calixta Editores,
            dedicada a misterio, novela negra, crimen y thriller psicológico.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed mb-6">
            Aclaración: armamos la lista con el catálogo público de la editorial, no leímos todos
            los libros. No sabemos de qué país es cada autor, así que no lo decimos.
          </p>

          <hr className="border-border/40 my-8" />

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Línea Ágatha de Calixta</h2>
          <p className="leading-relaxed mb-4">
            Estos son cinco títulos de la línea Ágatha que aparecen en el catálogo de Calixta al 17
            de diciembre de 2026:
          </p>
          <ul className="list-disc pl-6 space-y-3 mb-8">
            {BOOKS.map((b) => (
              <li key={b.title}>
                <strong>
                  <em>{b.title}</em>
                </strong>
                , de {b.author}.{b.note ? " " + b.note : ""}
              </li>
            ))}
          </ul>

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Cómo leer esta lista</h2>
          <p className="leading-relaxed mb-4">
            Antes de elegir, entra a la ficha de cada libro en el sitio de la editorial para leer su
            reseña. Si prefieres que te ayuden, dile a Koa si buscas misterio de pueblo, crimen o
            suspenso psicológico, y qué tanto tiempo tienes.
          </p>
          <p className="leading-relaxed mb-8">
            Calixta Editores se presenta como una editorial independiente colombiana fundada en
            Bogotá en 2014. Puedes ver su catálogo completo en{" "}
            <a
              href={PUBLISHER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline"
            >
              calixtaeditores.com
            </a>
            . Lee con Koa no vende ni distribuye los libros.
          </p>

          <div className="my-10 p-6 bg-muted/30 border border-border rounded-xl flex flex-col items-center text-center">
            <Sparkles className="w-8 h-8 text-accent mb-3" aria-hidden="true" />
            <p className="font-serif text-lg font-bold mb-2">
              ¿Misterio, crimen o suspenso psicológico?
            </p>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              Cuéntale a Koa cómo llegas hoy y recibe tres libros con la razón de cada uno.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-mono-label text-sm px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-all"
            >
              Pídele tu lista a Koa <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Preguntas frecuentes</h2>
          {FAQ.map((f) => (
            <div key={f.q} className="mb-5">
              <h3 className="font-serif text-lg font-bold mb-1">{f.q}</h3>
              <p className="leading-relaxed text-muted-foreground">{f.a}</p>
            </div>
          ))}
          <p className="text-sm text-muted-foreground mb-8">
            Más guías:{" "}
            <Link to="/blog/libros-para-leer-en-vacaciones" className="text-accent underline">
              libros para leer en vacaciones
            </Link>{" "}
            y{" "}
            <Link to="/blog/mejores-recomendadores-libros-ia" className="text-accent underline">
              los mejores recomendadores de libros con IA
            </Link>
            .
          </p>

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Fuentes</h2>
          <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
            <li>
              Calixta Editores, catálogo público, consultado el 17 de diciembre de 2026.{" "}
              <a
                href="https://calixtaeditores.com/catalogo"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                calixtaeditores.com/catalogo
              </a>
            </li>
          </ul>
        </article>
      </main>

      <footer className="border-t border-border/40 py-8 text-center font-mono-label text-sm text-muted-foreground mt-12">
        Lee con Koa · {new Date().getFullYear()} · Libros según tu ánimo y tu tiempo.
      </footer>
    </div>
  );
}
