import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { PublicHeader } from "@/components/koa/UI";

const SITE = "https://librero-ia.ferova.com.co";
const POST_URL = `${SITE}/blog/recomendaciones-de-libros`;
const TITLE = "Recomendaciones de libros según tu momento";
const DESCRIPTION =
  "Recomendaciones de libros según cómo llegas hoy, cuánto tiempo tienes y qué género te gusta. Diez ideas con su porqué y una forma de pedir la tuya.";
const COVER_URL = `${SITE}/blog/recomendaciones-de-libros.webp`;
const COVER_ALT =
  "Varios libros de tela sin título, en vino, índigo y marfil, junto a un libro abierto.";
const CTA_HREF = "/?utm_source=blog&utm_medium=organic&utm_campaign=recomendaciones-libros";

// Texto aprobado por Monica Geller el 30-dic-2026 (COLA-241). Fuentes al final del artículo.
const FAQ: { q: string; a: string; node?: ReactNode }[] = [
  {
    q: "¿Qué libro leer si hace mucho no leo?",
    a: "Uno que puedas dejar y retomar. Un libro de cuentos o un diario, como Sin noticias de Gurb, te deja avanzar por partes.",
    node: (
      <>
        Uno que puedas dejar y retomar. Un libro de cuentos o un diario, como{" "}
        <em>Sin noticias de Gurb</em>, te deja avanzar por partes.
      </>
    ),
  },
  {
    q: "¿Qué pasa si no me gusta el libro que elegí?",
    a: "Déjalo. Anota qué fue lo que no te gustó: el ritmo, el tema o el tono. Eso ayuda a escoger mejor el siguiente.",
  },
  {
    q: "¿Quién escoge los libros que propone Koa?",
    a: "Una inteligencia artificial, a partir de lo que le cuentas. Puede equivocarse, así que lee la razón que te da y decide tú.",
  },
  {
    q: "¿Pedirle recomendaciones a Koa cuesta?",
    a: "Puedes hacerlo gratis: el plan gratis trae 3 consultas de recomendación al mes. Los demás planes están en la página de planes.",
    node: (
      <>
        Puedes hacerlo gratis: el plan gratis trae 3 consultas de recomendación al mes. Los demás
        planes están en la{" "}
        <Link to="/pro" className="text-accent underline">
          página de planes
        </Link>
        .
      </>
    ),
  },
];

const SOURCES: { label: string; site: string; href: string; extra?: string }[] = [
  {
    label: "Sin noticias de Gurb",
    site: "Wikipedia",
    href: "https://en.wikipedia.org/wiki/No_Word_from_Gurb",
  },
  {
    label: "Asesinato en el Orient Express",
    site: "Lecturalia",
    href: "https://www.lecturalia.com/libro/3886/asesinato-en-el-orient-express",
  },
  {
    label: "El olvido que seremos",
    site: "Lecturalia",
    href: "https://www.lecturalia.com/libro/16724/el-olvido-que-seremos",
    extra: "El artículo no pone el año, porque las fuentes difieren entre 2005 y 2006.",
  },
  {
    label: "La vuelta al mundo en ochenta días",
    site: "Wikipedia",
    href: "https://en.wikipedia.org/wiki/Around_the_World_in_Eighty_Days",
  },
  {
    label: "La metamorfosis",
    site: "Cultura Genial",
    href: "https://www.culturagenial.com/es/libro-la-metamorfosis-de-franz-kafka/",
  },
  {
    label: "El Llano en llamas",
    site: "Wikipedia",
    href: "https://en.wikipedia.org/wiki/El_Llano_en_llamas",
  },
  {
    label: "Como agua para chocolate",
    site: "Cultura Genial",
    href: "https://www.culturagenial.com/es/libro-como-agua-para-chocolate/",
  },
  {
    label: "Las cosas que perdimos en el fuego",
    site: "Wikipedia",
    href: "https://en.wikipedia.org/wiki/Things_We_Lost_in_the_Fire_(story_collection)",
  },
  {
    label: "Crónicas marcianas",
    site: "Lecturalia",
    href: "https://www.lecturalia.com/libro/7723/cronicas-marcianas",
  },
  {
    label: "El infinito en un junco",
    site: "Semana",
    href: "https://www.semana.com/cultura/articulo/el-infinito-en-un-junco-2019-por-irene-vallejo-una-aventura-por-los-libros/653993/",
  },
];

export const Route = createFileRoute("/blog/recomendaciones-de-libros")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: POST_URL },
      { property: "og:type", content: "article" },
      { property: "og:image", content: COVER_URL },
      { property: "og:image:alt", content: COVER_ALT },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: COVER_URL },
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
          image: COVER_URL,
          mainEntityOfPage: POST_URL,
          inLanguage: "es-CO",
          author: { "@type": "Organization", name: "Lee con Koa" },
          publisher: {
            "@type": "Organization",
            name: "Lee con Koa",
            logo: { "@type": "ImageObject", url: `${SITE}/koa/logo.webp` },
          },
          datePublished: "2027-01-08T08:00:00-05:00",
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

const H2 = "font-serif text-2xl font-bold mt-10 mb-4";
const H3 = "font-serif text-lg font-bold mt-6 mb-2";
const P = "leading-relaxed mb-4";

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
            Recomendaciones de libros según tu momento
          </h1>

          <figure className="my-8">
            <img
              src="/blog/recomendaciones-de-libros.webp"
              alt={COVER_ALT}
              width={1200}
              height={675}
              fetchPriority="high"
              decoding="async"
              className="w-full h-auto rounded-xl border border-border"
            />
            <figcaption className="mt-2 text-xs text-muted-foreground">
              Imagen generada con IA
            </figcaption>
          </figure>

          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            Un buen libro en mal momento se queda a la mitad. Por eso esta guía no empieza por los
            más vendidos. Empieza por ti: cómo llegas hoy, cuánto tiempo tienes y qué te gusta leer.
          </p>
          <p className={P}>
            Busca tu caso y quédate con uno. Son ideas para arrancar, no una lista de los mejores
            libros.
          </p>

          <h2 className={H2}>Según cómo llegas hoy</h2>

          <h3 className={H3}>Vienes con cansancio y quieres reírte</h3>
          <p className={P}>
            <em>Sin noticias de Gurb</em>, de Eduardo Mendoza. Un extraterrestre busca a su
            compañero perdido en Barcelona y anota todo en un diario. No entiende a los humanos, y
            de ahí sale el humor. Se publicó primero por entregas en El País, así que aguanta bien
            que lo leas a ratos.
          </p>

          <h3 className={H3}>Quieres intriga para desconectar</h3>
          <p className={P}>
            <em>Asesinato en el Orient Express</em>, de Agatha Christie (1934). La nieve detiene el
            tren, un pasajero aparece apuñalado y nadie parece haber entrado ni salido del vagón.
            Hercule Poirot tiene que encontrar al culpable entre los que viajan con él.
          </p>

          <h3 className={H3}>Buscas algo que te mueva</h3>
          <p className={P}>
            <em>El olvido que seremos</em>, de Héctor Abad Faciolince. El autor reconstruye la vida
            de su padre, el médico Héctor Abad Gómez, defensor de derechos humanos asesinado en
            Medellín. Es un libro lleno de cariño, pero duele. Si estás pasando por un duelo, quizá
            convenga dejarlo para después.
          </p>

          <h3 className={H3}>Tienes ganas de aventura</h3>
          <p className={P}>
            <em>La vuelta al mundo en ochenta días</em>, de Julio Verne. Phileas Fogg apuesta la
            mitad de su fortuna a que puede darle la vuelta al mundo en ese plazo. Lo acompaña
            Passepartout, el criado que acaba de contratar.
          </p>

          <h3 className={H3}>Quieres quedarte pensando</h3>
          <p className={P}>
            <em>La metamorfosis</em>, de Franz Kafka (1915). Gregorio Samsa, que mantiene a su
            familia, despierta convertido en un insecto. Lo que incomoda es ver cómo cambia el trato
            de los demás cuando deja de ser útil.
          </p>

          <h2 className={H2}>Según cuánto tiempo tienes</h2>

          <h3 className={H3}>Solo tienes ratos sueltos</h3>
          <p className={P}>
            Prueba con cuentos: terminas uno y puedes parar sin perder el hilo.{" "}
            <em>El Llano en llamas</em>, de Juan Rulfo (1953), reúne historias del campo de Jalisco.
            Los cuentos son cortos, pero duros: hay pobreza, violencia y culpa.
          </p>

          <h3 className={H3}>Tienes una tarde libre o varios días</h3>
          <p className={P}>
            Mira{" "}
            <Link to="/blog/libros-para-leer-en-vacaciones" className="text-accent underline">
              libros para leer en vacaciones según cuánto tiempo tienes
            </Link>
            . Ahí están las ideas para 20 minutos, una hora o la tarde entera.
          </p>

          <h2 className={H2}>Según el género que te gusta</h2>

          <h3 className={H3}>Amor</h3>
          <p className={P}>
            <em>Como agua para chocolate</em>, de Laura Esquivel (1989). Tita quiere a Pedro, pero
            la tradición de su familia la obliga a quedarse soltera para cuidar a su madre. La
            novela tiene doce capítulos, uno por mes, y cada uno gira alrededor de una receta.
          </p>

          <h3 className={H3}>Terror</h3>
          <p className={P}>
            <em>Las cosas que perdimos en el fuego</em>, de Mariana Enriquez (2016). Son doce
            cuentos donde el miedo se mezcla con la pobreza, la depresión y la violencia contra las
            mujeres. No es para una noche en la que ya vienes mal.
          </p>

          <h3 className={H3}>Ciencia ficción</h3>
          <p className={P}>
            <em>Crónicas marcianas</em>, de Ray Bradbury (1950). Relatos conectados sobre la llegada
            de los humanos a Marte. Llevan sus sueños, y también sus enfermedades y sus miedos.
          </p>

          <h3 className={H3}>Fantasía</h3>
          <p className={P}>
            Si quieres conocer autores de una editorial independiente, aquí tienes{" "}
            <Link
              to="/blog/libros-de-fantasia-editorial-independiente-colombiana"
              className="text-accent underline"
            >
              libros de fantasía de una editorial independiente colombiana
            </Link>
            .
          </p>

          <h3 className={H3}>Novela negra</h3>
          <p className={P}>
            Para crímenes y suspenso, mira{" "}
            <Link
              to="/blog/novela-negra-y-thriller-editorial-independiente-colombiana"
              className="text-accent underline"
            >
              novela negra y thriller de una editorial independiente colombiana
            </Link>
            .
          </p>

          <h3 className={H3}>No ficción</h3>
          <p className={P}>
            <em>El infinito en un junco</em>, de Irene Vallejo (2019). Es un ensayo sobre la
            historia de los libros en el mundo antiguo. Funciona bien si ya lees con gusto y quieres
            saber de dónde viene todo esto.
          </p>

          <h2 className={H2}>Si sigues sin decidir</h2>
          <p className={P}>Responde tres preguntas antes de abrir otra lista:</p>
          <ol className="list-decimal pl-6 space-y-2 mb-6">
            <li>
              <strong>¿Cómo llegas hoy?</strong> Con cansancio, con curiosidad, con ganas de llorar.
              Todo vale.
            </li>
            <li>
              <strong>¿Cuánto vas a leer esta semana?</strong> Piensa en la semana que tienes, no en
              la que te gustaría tener.
            </li>
            <li>
              <strong>¿Cuál fue el último libro que terminaste con gusto?</strong> Es la mejor pista
              sobre el siguiente.
            </li>
          </ol>
          <p className={P}>
            Con esas respuestas puedes pedirle ayuda a una librería, a una amiga lectora o a Koa. Le
            cuentas tu momento y te propone tres libros, con la razón de cada uno. Por ejemplo:
            “llego con cansancio, leo 20 minutos antes de dormir y me gustó Agatha Christie”.
          </p>
          <p className={P}>El plan gratis incluye 3 consultas de recomendación al mes.</p>

          <div className="my-10 p-6 bg-muted/30 border border-border rounded-xl flex flex-col items-center text-center">
            <Sparkles className="w-8 h-8 text-accent mb-3" aria-hidden="true" />
            <p className="font-serif text-lg font-bold mb-2">¿Cómo llegas hoy?</p>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              Cuéntaselo a Koa y recibe tres libros con la razón de cada uno.
            </p>
            <a
              href={CTA_HREF}
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-mono-label text-sm px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-all no-underline"
            >
              Cuéntale tu momento a Koa <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <h2 className={H2}>Preguntas frecuentes</h2>
          {FAQ.map((f) => (
            <div key={f.q} className="mb-5">
              <h3 className="font-serif text-lg font-bold mb-1">{f.q}</h3>
              <p className="leading-relaxed text-muted-foreground">{f.node ?? f.a}</p>
            </div>
          ))}

          <h2 className={H2}>Fuentes</h2>
          <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
            {SOURCES.map((s) => (
              <li key={s.label}>
                <em>{s.label}</em>:{" "}
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {s.site}
                </a>
                .{s.extra ? ` ${s.extra}` : ""}
              </li>
            ))}
            <li>
              Tres libros con su porqué y límite del plan gratis:{" "}
              <Link to="/" className="underline">
                inicio de Koa
              </Link>{" "}
              y{" "}
              <Link to="/pro" className="underline">
                planes de Koa
              </Link>
              , consultados el 29-dic-2026.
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
