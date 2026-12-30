import type { ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Gift, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/koa/UI";

const SITE_URL = "https://librero-ia.ferova.com.co";
const POST_URL = `${SITE_URL}/blog/libros-para-regalar-en-navidad`;
const TITLE = "Libros para regalar en Navidad según a quién";
const DESCRIPTION =
  "Ideas de libros para regalar en Navidad según la persona: mamá, papá, quien casi no lee, adolescentes y niños. Y cómo pedirle otras opciones a Koa.";
const COVER_ALT =
  "Tres libros de tela sin título, atados con una cinta dorada, junto a una tarjeta en blanco y una rama de pino.";

// Datos de los libros comprobados en las fuentes del final, consultadas el 23-dic-2026.
// A quién regalar cada uno es una sugerencia editorial.
const BOOKS = [
  { title: "La casa de los espíritus", author: "Isabel Allende" },
  { title: "El general en su laberinto", author: "Gabriel García Márquez" },
  { title: "Relato de un náufrago", author: "Gabriel García Márquez" },
  { title: "El infinito en un junco", author: "Irene Vallejo" },
  { title: "La historia interminable", author: "Michael Ende" },
  { title: "Cuentos pintados", author: "Rafael Pombo" },
];

const FAQ = [
  {
    q: "¿Qué libro regalar a alguien que casi no lee?",
    a: "Uno que se pueda leer por partes. Relato de un náufrago es un buen ejemplo: nació como una serie de entregas en un periódico.",
  },
  {
    q: "¿Qué libro regalar si no conozco sus gustos?",
    a: "Pregúntale a alguien cercano cuál fue el último libro o la última serie que le gustó. Con ese dato ya puedes pedir una recomendación.",
  },
  {
    q: "¿Koa vende los libros?",
    a: "No. Koa recomienda, y no distribuye libros digitales. El libro lo compras en la librería que prefieras.",
  },
  {
    q: "¿Koa cobra?",
    a: "Tiene un plan gratis con 3 consultas al Oráculo al mes. También hay un plan Pro de pago, que está en la página de planes.",
  },
];

const SOURCES = [
  {
    book: "La casa de los espíritus",
    label: "Memoria Chilena",
    href: "https://www.memoriachilena.gob.cl/602/w3-article-94788.html",
  },
  {
    book: "La casa de los espíritus, resumen de la trama",
    label: "Cultura Genial",
    href: "https://www.culturagenial.com/es/la-casa-de-los-espiritus-de-isabel-allende/",
  },
  {
    book: "El general en su laberinto",
    label: "Wikipedia (en inglés)",
    href: "https://en.wikipedia.org/wiki/The_General_in_His_Labyrinth",
  },
  {
    book: "Relato de un náufrago",
    label: "Wikipedia (en inglés)",
    href: "https://en.wikipedia.org/wiki/The_Story_of_a_Shipwrecked_Sailor",
  },
  {
    book: "El infinito en un junco",
    label: "Semana",
    href: "https://www.semana.com/cultura/articulo/el-infinito-en-un-junco-2019-por-irene-vallejo-una-aventura-por-los-libros/653993/",
  },
  {
    book: "Premio Nacional de Ensayo 2020",
    label: "The Objective",
    href: "https://theobjective.com/cultura/2020-11-04/irene-vallejo-premio-nacional-de-ensayo-2020/",
  },
  {
    book: "La historia interminable",
    label: "Casa del Libro",
    href: "https://www.casadellibro.com.co/libro-la-historia-interminable/9788420471549/1128009",
  },
  {
    book: "Cuentos pintados",
    label: "El Espectador",
    href: "https://www.elespectador.com/?p=2960737",
  },
];

export const Route = createFileRoute("/blog/libros-para-regalar-en-navidad")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:url", content: POST_URL },
      { property: "og:type", content: "article" },
      { property: "og:image", content: `${SITE_URL}/koa/libros-para-regalar-en-navidad.jpg` },
      { property: "og:image:alt", content: COVER_ALT },
      { name: "twitter:card", content: "summary_large_image" },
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
          image: `${SITE_URL}/koa/libros-para-regalar-en-navidad.jpg`,
          mainEntityOfPage: POST_URL,
          inLanguage: "es-CO",
          author: { "@type": "Organization", name: "Lee con Koa" },
          publisher: {
            "@type": "Organization",
            name: "Lee con Koa",
            logo: { "@type": "ImageObject", url: `${SITE_URL}/koa/logo.webp` },
          },
          datePublished: "2026-12-23T12:00:00-05:00",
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
              inLanguage: "es",
            },
          })),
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

function H2({ children }: { children: ReactNode }) {
  return <h2 className="font-serif text-2xl font-bold mt-8 mb-4">{children}</h2>;
}

function P({ children, last = false }: { children: ReactNode; last?: boolean }) {
  return <p className={`leading-relaxed ${last ? "mb-8" : "mb-4"}`}>{children}</p>;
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
            {TITLE}
          </h1>

          <img
            src="/koa/libros-para-regalar-en-navidad.webp"
            alt={COVER_ALT}
            width={1600}
            height={900}
            fetchPriority="high"
            className="w-full h-auto rounded-xl mb-8"
          />

          <p className="text-lg text-muted-foreground leading-relaxed mb-4">
            Regalar un libro es fácil. Regalar uno que la persona sí quiera abrir es lo difícil.
            Para acertar, piensa primero en quién lo va a leer: qué temas le gustan y cuánto tiempo
            tiene.
          </p>
          <p className="text-lg text-muted-foreground leading-relaxed mb-8">
            Aquí van seis ideas, una por tipo de persona. Son un punto de partida, no una lista de
            los mejores libros.
          </p>

          <hr className="border-border/40 my-8" />

          <H2>Para tu mamá, si le gustan las historias de familia</H2>
          <P>
            <em>La casa de los espíritus</em>, de Isabel Allende (1982). Sigue a cuatro generaciones
            de la familia Trueba, desde comienzos del siglo XX hasta los años setenta, con la
            historia de Chile de fondo. Las mujeres de la familia llevan buena parte del relato.
          </P>
          <P last>
            No es lectura ligera: hay violencia y dictadura. Si prefiere algo más tranquilo, busca
            una historia de familia con menos drama.
          </P>

          <H2>Para tu papá, si le gusta la historia de Colombia</H2>
          <P last>
            <em>El general en su laberinto</em>, de Gabriel García Márquez (1989). Cuenta los
            últimos meses de Simón Bolívar: sale de Bogotá en 1830, baja por el río Magdalena y
            termina en Santa Marta. Es una novela. Parte de hechos reales, pero también inventa.
          </P>

          <H2>Para quien dice que no lee</H2>
          <P last>
            <em>Relato de un náufrago</em>, de Gabriel García Márquez (1970). Es la historia de Luis
            Alejandro Velasco, un marinero que pasó diez días en una balsa sin comida ni agua. Salió
            primero por entregas en El Espectador, en 1955, y por eso se deja leer por partes.
          </P>

          <H2>Para quien ya lee mucho</H2>
          <P last>
            <em>El infinito en un junco</em>, de Irene Vallejo (2019). Es un ensayo sobre la
            historia de los libros en el mundo antiguo, y ganó el Premio Nacional de Ensayo de
            España en 2020. Con lectores así hay un riesgo: que ya lo tengan. Pregunta antes, o pide
            que se pueda cambiar.
          </P>

          <H2>Para quien empieza la adolescencia y quiere fantasía</H2>
          <P last>
            <em>La historia interminable</em>, de Michael Ende. Bastian, un niño tímido, lee un
            libro mágico y termina metido en la historia: el reino de Fantasia está en peligro y
            necesita ayuda. Una librería la recomienda para lectores de 10 a 12 años; si es mayor,
            pregúntale primero qué está leyendo.
          </P>

          <H2>Para niños pequeños</H2>
          <P last>
            Los <em>Cuentos pintados</em>, de Rafael Pombo, donde está{" "}
            <em>El renacuajo paseador</em>. Son cuentos en verso y se disfrutan más leídos en voz
            alta. Hay muchas ediciones, así que mira las ilustraciones antes de comprar.
          </P>

          <H2>Tres cosas antes de comprar</H2>
          <ol className="list-decimal pl-6 space-y-3 mb-8">
            <li>
              <strong>Pregunta si se puede cambiar.</strong> Es la forma más simple de no
              preocuparte por si ya lo tiene.
            </li>
            <li>
              <strong>Revisa la letra.</strong> Algunas ediciones de bolsillo traen letra pequeña, y
              para algunas personas eso decide si lo leen o no.
            </li>
            <li>
              <strong>Escribe una línea en la primera página.</strong> Di por qué pensaste en esa
              persona. Si crees que lo va a cambiar, pon la nota en una tarjeta.
            </li>
          </ol>

          <H2>¿No está tu persona en la lista?</H2>
          <P>
            Entra a Koa y pregúntale al Oráculo: te propone tres libros con la razón de cada uno.
            Escríbele que es un regalo, qué le gusta a esa persona y cuánto tiempo tiene para leer.
            Por ejemplo: “es un regalo para mi hermana, le gustan las novelas cortas y lee en el
            bus”.
          </P>
          <P>
            Koa está hecha para recomendarte a ti, y también tiene en cuenta los libros que guardas
            en tu biblioteca. Por eso, aclara siempre que es para otra persona y revisa las tres
            opciones antes de comprar.
          </P>
          <P last>Necesitas una cuenta. El plan gratis incluye 3 consultas al Oráculo al mes.</P>

          <div className="my-10 p-6 bg-muted/30 border border-border rounded-xl flex flex-col items-center text-center">
            <Gift className="w-8 h-8 text-accent mb-3" aria-hidden="true" />
            <p className="font-serif text-lg font-bold mb-2">¿A quién le vas a regalar?</p>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              Cuéntaselo a Koa y recibe tres libros con la razón de cada uno.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground font-mono-label text-sm px-6 py-2.5 rounded-lg hover:bg-primary/90 transition-all"
            >
              Pídele tu lista a Koa <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <P last>
            ¿El libro es para ti? Mira{" "}
            <Link to="/blog/libros-para-leer-en-vacaciones" className="text-accent underline">
              libros para leer en vacaciones según cuánto tiempo tienes
            </Link>
            .
          </P>

          <H2>Preguntas frecuentes</H2>
          {FAQ.map((f) => (
            <div key={f.q} className="mb-5">
              <h3 className="font-serif text-lg font-bold mb-1">{f.q}</h3>
              <p className="leading-relaxed text-muted-foreground">{f.a}</p>
            </div>
          ))}
          <p className="text-sm text-muted-foreground mb-8">
            Compara los planes en la{" "}
            <Link to="/pro" className="text-accent underline">
              página de planes
            </Link>
            .
          </p>

          <H2>Fuentes</H2>
          <ul className="list-disc pl-6 space-y-2 text-sm text-muted-foreground">
            {SOURCES.map((s) => (
              <li key={s.href}>
                {s.book}:{" "}
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="underline">
                  {s.label}
                </a>
                .
              </li>
            ))}
          </ul>
        </article>
      </main>

      <footer className="border-t border-border/40 py-8 text-center font-mono-label text-sm text-muted-foreground mt-12">
        Lee con Koa · {new Date().getFullYear()} · Libros según tu ánimo y tu tiempo.
      </footer>
    </div>
  );
}
