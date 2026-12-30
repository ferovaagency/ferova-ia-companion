import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/koa/UI";

const POST_URL = "https://librero-ia.ferova.com.co/blog/libros-para-leer-en-vacaciones";
const TITLE = "Libros para leer en vacaciones según tu tiempo libre";
const DESCRIPTION =
  "¿Tienes 20 minutos, una hora o la tarde entera? Ideas de libros para leer en vacaciones según el tiempo que tienes, y cómo pedirle tu lista a Koa.";

const FAQ = [
  {
    q: "¿Cuánto se lee en 20 minutos?",
    a: "Unas 5.000 palabras para un lector promedio, según la velocidad media de 238 a 260 palabras por minuto (Brysbaert, 2019).",
  },
  {
    q: "¿Qué libro corto leer en vacaciones?",
    a: "Una novela breve o un libro de cuentos. Crónica de una muerte anunciada y El viejo y el mar son dos ejemplos clásicos.",
  },
  {
    q: "¿Pedirle libros a Koa tiene costo?",
    a: "Puedes hacerlo gratis: el plan gratis incluye 3 consultas al Oráculo al mes. Con Lee con Koa Pro no tienes ese límite.",
  },
  {
    q: "¿Qué pasa si no termino el libro?",
    a: "Nada. Pídele a Koa otro más corto o de otro ánimo.",
  },
];

export const Route = createFileRoute("/blog/libros-para-leer-en-vacaciones")({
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
          headline: "Libros para leer en vacaciones según cuánto tiempo tienes",
          description: DESCRIPTION,
          mainEntityOfPage: POST_URL,
          inLanguage: "es-CO",
          author: { "@type": "Organization", name: "Lee con Koa" },
          publisher: {
            "@type": "Organization",
            name: "Lee con Koa",
            logo: { "@type": "ImageObject", url: "https://librero-ia.ferova.com.co/koa/logo.webp" },
          },
          datePublished: "2026-12-15T12:00:00-05:00",
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  }),
  component: BlogPage,
});

function AskKoa({ phrase }: { phrase: string }) {
  return (
    <p className="leading-relaxed mb-8 text-muted-foreground">
      Pídele a{" "}
      <Link to="/" className="text-accent underline">
        Koa
      </Link>{" "}
      tu lista diciéndole “{phrase}”.
    </p>
  );
}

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
            Libros para leer en vacaciones según cuánto tiempo tienes
          </h1>

          <p className="text-lg text-muted-foreground leading-relaxed mb-8">
            En vacaciones casi nadie tiene “todo el tiempo del mundo”. Hay viajes, familia, novenas
            y almuerzos largos. Por eso, en vez de una lista larga, esta guía empieza por la
            pregunta que importa: ¿cuánto tiempo tienes al día?
          </p>

          <hr className="border-border/40 my-8" />

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Cuánto alcanzas a leer</h2>
          <p className="leading-relaxed mb-4">
            Una revisión de 190 estudios calculó que un adulto lee en silencio, en promedio, unas
            238 palabras por minuto en no ficción y unas 260 en ficción (Brysbaert, 2019). Con 20
            minutos al día son unas 5.000 palabras: un cuento largo o dos capítulos de una novela.
          </p>
          <p className="leading-relaxed mb-8">
            No es una meta. Es para que elijas un libro que puedas terminar y no uno que se quede en
            la mesa de noche hasta marzo.
          </p>

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Si tienes 20 minutos al día</h2>
          <p className="leading-relaxed mb-4">
            Busca libros cortos o de cuentos, que se dejan y se retoman sin perder el hilo.
          </p>
          <ul className="list-disc pl-6 space-y-3 mb-6">
            <li>
              <strong>Cuentos.</strong> Cada cuento se termina en una sentada. Sirven para la sala
              de espera, el bus o antes de dormir.
            </li>
            <li>
              <strong>Novelas breves.</strong> <em>Crónica de una muerte anunciada</em>, de Gabriel
              García Márquez, y <em>El viejo y el mar</em>, de Ernest Hemingway, son novelas cortas
              que se pueden terminar en una o dos semanas leyendo un rato al día.
            </li>
          </ul>
          <AskKoa phrase="tengo 20 minutos al día" />

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Si tienes una hora al día</h2>
          <p className="leading-relaxed mb-4">
            Con una hora puedes entrar en una novela completa sin que se te olvide quién es quién.
          </p>
          <ul className="list-disc pl-6 space-y-3 mb-6">
            <li>
              <strong>Novelas de extensión media,</strong> de las que atrapan desde el primer
              capítulo.
            </li>
            <li>
              <strong>Ensayo o crónica</strong> sobre un tema que te guste: viajes, historia,
              ciencia.
            </li>
          </ul>
          <AskKoa phrase="tengo una hora al día y quiero algo que me atrape" />

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Si tienes la tarde entera</h2>
          <p className="leading-relaxed mb-4">
            Las vacaciones largas son buenas para el libro que llevas años aplazando.
          </p>
          <ul className="list-disc pl-6 space-y-3 mb-6">
            <li>
              <strong>Novelas largas o sagas.</strong> El ritmo de las vacaciones ayuda a no perder
              el hilo.
            </li>
            <li>
              <strong>Clásicos que se leen mejor sin afán.</strong> <em>Cien años de soledad</em>,
              de García Márquez, pide atención a los nombres de la familia Buendía; con tardes
              libres se disfruta más.
            </li>
          </ul>
          <AskKoa phrase="tengo tardes libres y quiero un libro largo" />

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Cómo funciona Koa</h2>
          <p className="leading-relaxed mb-6">
            Koa es el recomendador de libros de Ferova. Le cuentas cómo llegas hoy y cuánto tiempo
            tienes, y te propone tres libros con la razón de cada uno. El plan gratis incluye 3
            consultas al mes, y en diciembre está el Adviento lector. Si quieres comparar opciones,
            lee también{" "}
            <Link to="/blog/mejores-recomendadores-libros-ia" className="text-accent underline">
              los mejores recomendadores de libros con IA
            </Link>
            . Y si el libro es para otra persona, mira estas ideas de{" "}
            <Link to="/blog/libros-para-regalar-en-navidad" className="text-accent underline">
              libros para regalar en Navidad
            </Link>
            .
          </p>

          <div className="my-10 p-6 bg-muted/30 border border-border rounded-xl flex flex-col items-center text-center">
            <Sparkles className="w-8 h-8 text-accent mb-3" aria-hidden="true" />
            <p className="font-serif text-lg font-bold mb-2">¿Cuánto tiempo tienes hoy?</p>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              Cuéntaselo a Koa y recibe tres libros con la razón de cada uno.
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
            ¿Más dudas sobre Koa? Revisa las{" "}
            <Link to="/faq" className="text-accent underline">
              preguntas frecuentes
            </Link>
            .
          </p>

          <h2 className="font-serif text-2xl font-bold mt-8 mb-4">Fuentes</h2>
          <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
            <li>
              Brysbaert, M. (2019). “How many words do we read per minute? A review and
              meta-analysis of reading rate”. Journal of Memory and Language, 109, 104047.{" "}
              <a
                href="https://doi.org/10.1016/j.jml.2019.104047"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                doi.org/10.1016/j.jml.2019.104047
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
