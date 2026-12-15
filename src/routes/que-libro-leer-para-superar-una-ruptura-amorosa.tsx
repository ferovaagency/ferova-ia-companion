import { createFileRoute } from "@tanstack/react-router";
import { GuidePage, GuideLinks, guideHead, faqSchema, articleSchema, type Faq } from "@/components/koa/Guide";

const PATH = "/que-libro-leer-para-superar-una-ruptura-amorosa";
const TITLE = "Qué libro leer para superar una ruptura amorosa";
const DESC = "Libros para acompañar una ruptura amorosa: para entender lo que pasó, para sentirte menos solo y para volver a mirar hacia adelante.";

const faqs: Faq[] = [
  { q: "¿Qué tipo de libro conviene después de una ruptura?", a: "Depende del momento: al inicio ayudan las historias que acompañan; más adelante, los libros de reflexión sobre el amor y el propio camino." },
  { q: "¿Es buena idea leer novelas de amor?", a: "Puede serlo o no. Si te remueve demasiado, prueba una historia de aventuras o una de reflexión y deja el romance para después." },
  { q: "¿Un libro puede reemplazar ayuda profesional?", a: "No. Leer acompaña, pero si el dolor te desborda, hablar con un profesional es lo más útil." },
];

const picks: [string, string, string][] = [
  ["Cartas a un joven poeta", "Rainer Maria Rilke", "Cartas breves sobre soledad y crecer a través de lo difícil."],
  ["Comer, rezar, amar", "Elizabeth Gilbert", "Memorias de un viaje tras un divorcio, entre humor y búsqueda."],
  ["El arte de amar", "Erich Fromm", "Ensayo sobre el amor como práctica, no solo como sentimiento."],
  ["Persuasión", "Jane Austen", "Novela sobre una segunda oportunidad, de tono sereno."],
  ["El hombre en busca de sentido", "Viktor Frankl", "Reflexión sobre dar sentido a lo que duele."],
  ["Siddhartha", "Hermann Hesse", "Novela corta para quien necesita cambiar de rumbo."],
];

export const Route = createFileRoute("/que-libro-leer-para-superar-una-ruptura-amorosa")({
  head: () => guideHead(PATH, `${TITLE} — Lee con Koa`, DESC, [articleSchema(PATH, TITLE, DESC), faqSchema(faqs)]),
  component: Page,
});

function Page() {
  return (
    <GuidePage
      eyebrow="Qué leer"
      title={TITLE}
      answer="Para una ruptura sirven los libros que acompañan sin presionar: cartas, memorias y reflexiones sobre el amor y la soledad. Aquí tienes seis para empezar, según cómo te sientas."
      faqs={faqs}
    >
      <h2>Seis lecturas para acompañarte</h2>
      <ul className="list-disc pl-6 space-y-2">
        {picks.map(([t, a, d]) => (
          <li key={t}><strong>{t}</strong>, de {a}. {d}</li>
        ))}
      </ul>
      <h2>Cómo elegir entre ellas</h2>
      <p>Si estás en carne viva, empieza por lo breve (Rilke o Siddhartha). Si necesitas sonreír, Gilbert. Si quieres entender qué pasó, Fromm. Si te apetece una historia, Austen.</p>
      <p className="koa-muted text-sm">Esta lista es una guía de lectura, no un tratamiento.</p>
      <GuideLinks />
    </GuidePage>
  );
}
