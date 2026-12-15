import { createFileRoute } from "@tanstack/react-router";
import { GuidePage, GuideLinks, guideHead, faqSchema, articleSchema, type Faq } from "@/components/koa/Guide";

const PATH = "/que-libro-leer-segun-tu-estado-de-animo";
const TITLE = "Qué libro leer según tu estado de ánimo";
const DESC = "Recomendaciones de libros según cómo te sientas: cansado, triste, ansioso, con ganas de intriga, de aventura o de pensar. Clásicos fáciles de conseguir.";

const faqs: Faq[] = [
  { q: "¿Cómo elijo un libro según mi estado de ánimo?", a: "Pregúntate si quieres acompañar lo que sientes o cambiarlo. Si estás agotado, elige algo corto y ligero; si necesitas desconectar, intriga o aventura; si quieres entenderte, un libro de ideas." },
  { q: "¿Y si no sé cómo me siento?", a: "Empieza por el tiempo que tienes y la energía: un libro breve de capítulos cortos es una apuesta segura." },
  { q: "¿Puede Koa recomendarme según mi ánimo?", a: "Sí. El Oráculo de Lee con Koa te propone tres libros según lo que le cuentes. Puedes probarlo sin crear cuenta." },
];

const moods: { mood: string; intro: string; books: [string, string, string][] }[] = [
  { mood: "Cansado y con ganas de reír", intro: "Humor y capítulos que se leen solos.", books: [
    ["La guía del autoestopista galáctico", "Douglas Adams", "Comedia de ciencia ficción, absurda y rápida."],
    ["Tres hombres en un bote", "Jerome K. Jerome", "Humor inglés clásico sobre un viaje por el Támesis."],
    ["Buenos presagios", "Terry Pratchett y Neil Gaiman", "Un ángel y un demonio intentan evitar el fin del mundo."],
  ] },
  { mood: "Triste o necesitado de consuelo", intro: "Historias que acompañan sin exigir demasiado.", books: [
    ["El jardín secreto", "Frances Hodgson Burnett", "Una niña y un jardín abandonado que vuelve a la vida."],
    ["Un monstruo viene a verme", "Patrick Ness", "Una historia sobre el duelo, breve e intensa."],
    ["El hombre en busca de sentido", "Viktor Frankl", "Reflexión sobre encontrar sentido en circunstancias difíciles."],
  ] },
  { mood: "Ansioso y con ganas de calma", intro: "Ritmo lento y prosa serena.", books: [
    ["Walden", "Henry David Thoreau", "Dos años de vida sencilla junto a un lago."],
    ["Siddhartha", "Hermann Hesse", "Novela breve sobre la búsqueda interior."],
    ["El viejo y el mar", "Ernest Hemingway", "Un pescador, un pez enorme y una prosa sobria."],
  ] },
  { mood: "Con ganas de intriga", intro: "Para desconectar con un buen misterio.", books: [
    ["Asesinato en el Orient Express", "Agatha Christie", "Un crimen en un tren detenido por la nieve."],
    ["Rebeca", "Daphne du Maurier", "Suspense psicológico en una mansión con secretos."],
  ] },
  { mood: "Con ganas de aventura", intro: "Para escapar a otro lugar.", books: [
    ["El hobbit", "J. R. R. Tolkien", "Una aventura de fantasía clásica y accesible."],
    ["La isla del tesoro", "Robert Louis Stevenson", "Piratas, mapas y un tesoro enterrado."],
  ] },
  { mood: "Con ganas de pensar", intro: "Novelas que dejan preguntas.", books: [
    ["Ensayo sobre la ceguera", "José Saramago", "Una epidemia de ceguera pone a prueba a una sociedad."],
    ["El extranjero", "Albert Camus", "Novela corta sobre el absurdo y la indiferencia."],
    ["1984", "George Orwell", "Distopía sobre vigilancia y control."],
  ] },
];

export const Route = createFileRoute("/que-libro-leer-segun-tu-estado-de-animo")({
  head: () => guideHead(PATH, `${TITLE} — Lee con Koa`, DESC, [articleSchema(PATH, TITLE, DESC), faqSchema(faqs)]),
  component: Page,
});

function Page() {
  return (
    <GuidePage
      eyebrow="Qué leer"
      title={TITLE}
      answer="Si estás cansado, elige humor o algo breve; si estás triste, una historia que acompañe; si estás ansioso, prosa serena; si quieres escapar, intriga o aventura. Aquí tienes recomendaciones por cada ánimo."
      faqs={faqs}
    >
      {moods.map((m) => (
        <section key={m.mood}>
          <h2>{m.mood}</h2>
          <p className="koa-muted">{m.intro}</p>
          <ul className="list-disc pl-6 space-y-2 mt-3">
            {m.books.map(([t, a, d]) => (
              <li key={t}><strong>{t}</strong>, de {a}. {d}</li>
            ))}
          </ul>
        </section>
      ))}
      <p className="koa-muted text-sm">Son sugerencias generales, no un diagnóstico: si lo que sientes pesa mucho, hablar con un profesional también cuenta.</p>
      <GuideLinks />
    </GuidePage>
  );
}
