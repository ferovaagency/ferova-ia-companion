import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { PublicHeader } from "@/components/koa/UI";

export const SITE = "https://librero-ia.ferova.com.co";
export const GUIDE_DATE = "2026-12-15";

export type Faq = { q: string; a: string };

export function faqSchema(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

export function articleSchema(path: string, headline: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    description,
    inLanguage: "es",
    datePublished: GUIDE_DATE,
    dateModified: GUIDE_DATE,
    mainEntityOfPage: `${SITE}${path}`,
    author: { "@type": "Organization", name: "Equipo de Lee con Koa", url: SITE },
    publisher: { "@type": "Organization", name: "Ferova", url: "https://ferova.com.co" },
  };
}

export function guideHead(path: string, title: string, description: string, schemas: object[]) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: `${SITE}${path}` },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `${SITE}${path}` }],
    scripts: schemas.map((s) => ({ type: "application/ld+json", children: JSON.stringify(s) })),
  };
}

/** Página estática liviana: respuesta directa, contenido, preguntas frecuentes visibles, autor y fecha. */
export function GuidePage({
  eyebrow,
  title,
  answer,
  faqs,
  children,
}: {
  eyebrow: string;
  title: string;
  answer: string;
  faqs: Faq[];
  children: ReactNode;
}) {
  return (
    <div className="koa-app">
      <PublicHeader active="blog" />
      <main className="koa-container max-w-3xl">
        <p className="koa-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="koa-muted text-sm mt-2">
          Por el Equipo de Lee con Koa · <time dateTime={GUIDE_DATE}>15 de diciembre de 2026</time>
        </p>
        <p className="text-lg mt-6 font-semibold">{answer}</p>
        <div className="mt-8 space-y-5 leading-relaxed">{children}</div>
        <section className="border-t border-border mt-10 pt-6">
          <h2 className="mb-4">Preguntas frecuentes</h2>
          <div className="space-y-5">
            {faqs.map(({ q, a }) => (
              <div key={q}>
                <h3 className="font-semibold">{q}</h3>
                <p className="koa-muted mt-1">{a}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="border-t border-border mt-10 pt-6">
          <h2>¿Quieres que Koa te proponga tres libros para hoy?</h2>
          <p className="koa-muted mt-2">Cuéntale cómo estás y recibe tres opciones con el porqué de cada una, sin crear cuenta.</p>
          <Link to="/" hash="oraculo-demo" className="koa-button mt-4 inline-flex">Probar el Oráculo</Link>
        </section>
      </main>
    </div>
  );
}

export function GuideLinks() {
  return (
    <p className="koa-muted text-sm">
      Más guías: <Link to="/que-es-lee-con-koa" className="underline">Qué es Lee con Koa</Link> ·{" "}
      <Link to="/que-libro-leer-segun-tu-estado-de-animo" className="underline">Qué libro leer según tu estado de ánimo</Link> ·{" "}
      <Link to="/que-libro-leer-para-superar-una-ruptura-amorosa" className="underline">Qué libro leer para superar una ruptura</Link>.
    </p>
  );
}
