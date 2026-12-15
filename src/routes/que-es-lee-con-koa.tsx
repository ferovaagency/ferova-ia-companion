import { createFileRoute, Link } from "@tanstack/react-router";
import { GuidePage, GuideLinks, guideHead, faqSchema, SITE, GUIDE_DATE, type Faq } from "@/components/koa/Guide";

const PATH = "/que-es-lee-con-koa";
const TITLE = "Qué es Lee con Koa: tu compañero lector con IA";
const DESC = "Lee con Koa es una app para elegir qué leer según tu momento, organizar tu biblioteca y registrar tu progreso. Cómo funciona, qué incluye y qué no hace.";

const faqs: Faq[] = [
  { q: "¿Qué es Lee con Koa?", a: "Es una aplicación web para lectores: te propone tres libros según tu momento, organiza tu biblioteca y guarda tu avance, tus citas y tus notas." },
  { q: "¿Es gratis?", a: "Sí, hay un plan gratis. Lee con Koa Pro cuesta 7 USD al mes o 70 USD al año y desbloquea el Oráculo ilimitado, más bingos, el Adviento completo y una biblioteca sin límite. No hay prueba gratis de Pro." },
  { q: "¿Mis libros y notas son públicos?", a: "No. Tu biblioteca, tus notas y tus conversaciones son privadas para tu cuenta." },
  { q: "¿Distribuye ebooks?", a: "No. Koa te ayuda a decidir y a organizar lo que lees; los libros los consigues donde prefieras." },
  { q: "¿Sustituye atención médica o psicológica?", a: "No. Koa acompaña lecturas y preferencias que tú expresas; no diagnostica ni ofrece tratamientos." },
];

export const Route = createFileRoute("/que-es-lee-con-koa")({
  head: () =>
    guideHead(PATH, TITLE, DESC, [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Lee con Koa",
        url: SITE,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Web",
        inLanguage: "es",
        description: DESC,
        datePublished: GUIDE_DATE,
        author: { "@type": "Organization", name: "Ferova", url: "https://ferova.com.co" },
        offers: [
          { "@type": "Offer", name: "Gratis", price: "0", priceCurrency: "USD" },
          { "@type": "Offer", name: "Pro mensual", price: "7", priceCurrency: "USD" },
          { "@type": "Offer", name: "Pro anual", price: "70", priceCurrency: "USD" },
        ],
      },
      faqSchema(faqs),
    ]),
  component: Page,
});

function Page() {
  return (
    <GuidePage
      eyebrow="Guía"
      title="Qué es Lee con Koa"
      answer="Lee con Koa es un compañero lector con IA: le cuentas cómo estás y qué te apetece, y te propone tres libros con el porqué de cada uno. Además organiza tu biblioteca y registra tu progreso real."
      faqs={faqs}
    >
      <h2>Qué hace</h2>
      <ul className="list-disc pl-6 space-y-2">
        <li><strong>El Oráculo:</strong> recomienda tres libros verificados en un catálogo, según tu estado de ánimo, el tiempo que tienes y tus pendientes.</li>
        <li><strong>Tu biblioteca:</strong> registra libros por ISBN, importa tu archivo de Goodreads y ordena por estado: leyendo, por leer y leídos.</li>
        <li><strong>El cuaderno:</strong> guarda citas, fotos transcritas y reflexiones.</li>
        <li><strong>Aventuras:</strong> bingos lectores, Adviento y retos que cuentan avance de lectura real.</li>
      </ul>
      <h2>Para quién es</h2>
      <p>Para quien tiene ganas de leer pero no sabe qué, y para quien quiere llevar su lectura sin hojas de cálculo. Si quieres ver cómo recomienda, <Link to="/" hash="oraculo-demo" className="underline">prueba el Oráculo</Link> sin cuenta.</p>
      <h2>Qué no es</h2>
      <p>No vende ni distribuye ebooks y no es un servicio de salud. Los detalles de planes están en la página de <Link to="/pro" className="underline">planes</Link>.</p>
      <GuideLinks />
    </GuidePage>
  );
}
