import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { isNativeApp } from "@/lib/platform";
import { ArrowRight, BookOpen, Sparkles, NotebookPen, ScanLine, Flame, Compass, Moon, Play } from "lucide-react";
import { PublicOracleDemo } from "@/components/koa/PublicOracleDemo";
export const Route = createFileRoute("/")({
  // En la app de tienda no hay portada de venta: se entra directo a la app.
  beforeLoad: () => {
    if (isNativeApp()) throw redirect({ to: "/discover" });
  },
  head: () => ({
    meta: [
      { title: "Lee con Koa — Descubre tu próxima lectura" },
      {
        name: "description",
        content:
          "Cuéntale a Koa cómo estás y descubre tres libros para tu momento. Organiza tu biblioteca, guarda tus citas y vuelve a disfrutar de leer.",
      },
      { property: "og:title", content: "Lee con Koa — Tu próxima lectura empieza contigo" },
      { property: "og:description", content: "Tres lecturas para tu momento, una biblioteca privada y tu progreso real." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://librero-ia.ferova.com.co/koa/read.webp" },
      { name: "twitter:image", content: "https://librero-ia.ferova.com.co/koa/read.webp" },
    ],
    links: [{ rel: "canonical", href: "https://librero-ia.ferova.com.co/" }],
  }),
  component: Home,
});

// Titular que entra palabra por palabra, como en Dusk.
function Words({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <span key={i} className="lp-word" style={{ animationDelay: `${delay + i * 70}ms` }}>
          {w}&nbsp;
        </span>
      ))}
    </>
  );
}

function PhoneMock() {
  return (
    <div className="lp-phone" aria-hidden="true">
      <div className="lp-phone-screen">
        <div className="lp-phone-bar">
          <span>9:41</span>
          <span className="lp-island" />
          <span>●●●</span>
        </div>
        <p className="lp-phone-hello">Buenas noches</p>
        <p className="lp-phone-title">Tu lectura de hoy<br />en 20 minutos</p>
        <p className="lp-phone-sub">Página 120 de 300 · Capítulo 9</p>
        <img src="/koa/read.webp" alt="" className="lp-phone-koa" width={220} height={220} />
        <div className="lp-phone-actions">
          <span><Sparkles size={14} />Oráculo</span>
          <span><BookOpen size={14} />Leer</span>
          <span><NotebookPen size={14} />Cuaderno</span>
        </div>
        <span className="lp-phone-cta">Empezar a leer</span>
      </div>
    </div>
  );
}

const features = [
  { title: "El Oráculo", text: "Cuéntale tu momento y recibe tres libros con el porqué.", tone: "lp-art-indigo", icon: Sparkles, widget: <div className="lp-widget"><b>Algo ligero y con humor</b><small>3 opciones verificadas en el catálogo</small></div> },
  { title: "Tu biblioteca", text: "Escáner ISBN, importación de Goodreads y estantes por estado.", tone: "lp-art-violet", icon: ScanLine, widget: <div className="lp-widget"><b>Leyendo · Por leer · Leídos</b><small>Todo en un solo lugar</small></div> },
  { title: "El cuaderno", text: "Citas, fotos transcritas y reflexiones dictadas.", tone: "lp-art-amber", icon: NotebookPen, widget: <div className="lp-widget"><b>«Hay libros que llegan justo a tiempo»</b><small>Guardada en la página 84</small></div> },
  { title: "Aventuras", text: "Bingos lectores, Adviento y retos que cuentan tu avance real.", tone: "lp-art-mint", icon: Compass, widget: <div className="lp-widget"><b>Bingo 4 × 4</b><small>Una línea más para completarlo</small></div> },
];

function Home() {
  return (
    <div className="koa-app lp">
      <header className="koa-header">
        <Link to="/" className="koa-brand">
          <img src="/koa/icon.webp" width={30} height={30} alt="" />
          <span>Lee con Koa</span>
        </Link>
        <nav aria-label="Secciones" className="koa-desktop-nav">
          <a href="#inicio" className="active">Inicio</a>
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#oraculo-demo">Oráculo</a>
          <Link to="/pro">Planes</Link>
          <Link to="/faq">Ayuda</Link>
        </nav>
        <Link to="/auth" className="koa-button">Entrar</Link>
      </header>

      <main>
        <section id="inicio" className="lp-hero">
          <div className="lp-sky" aria-hidden="true" />
          <h1 className="lp-display">
            <Words text="¿No sabes qué leer?" />
            <br />
            <span className="lp-display-soft"><Words text="Descúbrelo con Koa." delay={320} /></span>
          </h1>
          <p className="lp-lead">
            Hay un libro para cada momento. Cuéntale a Koa cómo estás, qué te apetece y cuánto tiempo tienes.
          </p>
          <div className="lp-stage">
            <div className="lp-orbit" aria-hidden="true" />
            <div className="lp-float lp-float-1" aria-hidden="true">
              <small>Racha lectora</small>
              <b><Flame size={18} /> Sin prisa</b>
            </div>
            <div className="lp-float lp-float-2" aria-hidden="true">
              <small>Leyendo ahora</small>
              <b>Página 120</b>
              <span className="lp-float-play"><Play size={12} fill="currentColor" /></span>
            </div>
            <div className="lp-float lp-float-3" aria-hidden="true">
              <small>Tu semana</small>
              <div className="lp-bars">{[30, 55, 40, 80, 62, 25, 45].map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}</div>
            </div>
            <div className="lp-float lp-float-4" aria-hidden="true">
              <small>Para esta noche</small>
              <b><Moon size={16} /> 3 historias</b>
            </div>
            <PhoneMock />
          </div>
        </section>

        <aside className="lp-pin">
          <span>Un libro para tu momento.</span>
          <a href="#oraculo-demo" className="koa-button">Encontrar mi lectura</a>
        </aside>

        <section className="lp-sheet">
          <p className="lp-statement">
            Lee con Koa es un <span className="lp-tag"><img src="/koa/icon.webp" alt="" width={28} height={28} /> compañero lector</span>{" "}
            que convierte tu <span className="lp-tag"><span className="lp-tag-dot" /> momento</span>{" "}
            en <span className="lp-tag"><BookOpen size={22} /> tu próxima lectura</span>
          </p>
          <div className="lp-features">
            {features.map((f) => (
              <article key={f.title} className={`lp-feature ${f.tone}`}>
                <div className="lp-feature-head">
                  <f.icon size={18} />
                  <h3>{f.title}</h3>
                </div>
                <p>{f.text}</p>
                {f.widget}
              </article>
            ))}
          </div>
        </section>

        <section className="lp-night">
          <h2 className="lp-display lp-display-md">
            <Words text="Deja que la historia empiece." />
          </h2>
        </section>

        <section id="como-funciona" className="lp-steps">
          <p className="koa-eyebrow">Del «no sé qué leer» a la primera página</p>
          <h2 className="lp-h2">Tu próxima lectura empieza contigo.</h2>
          <div className="lp-steps-grid">
            {[
              ["01", "Cuéntale tu momento", "Algo ligero después de un día largo. Intriga para desconectar. Una historia que te saque del bloqueo."],
              ["02", "Descubre tus tres opciones", "Koa considera tus pendientes y preferencias, y explica por qué cada libro podría encajar contigo."],
              ["03", "Haz espacio para leer", "Elige tu historia, guarda tu avance y conserva las palabras que te acompañan."],
            ].map(([n, t, d]) => (
              <article className="koa-card" key={n}>
                <span className="lp-step-n">{n} / 03</span>
                <h3 className="text-2xl my-4 tracking-tight">{t}</h3>
                <p className="koa-muted">{d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="lp-demo">
          <div className="koa-card"><PublicOracleDemo /></div>
        </section>

        <section id="planes" className="lp-steps">
          <p className="koa-eyebrow">Planes</p>
          <h2 className="lp-h2">Gratis para empezar.</h2>
          <div className="lp-steps-grid">
            <article className="koa-card">
              <h3 className="text-2xl my-2 tracking-tight">Gratis</h3>
              <p className="koa-muted">3 consultas al Oráculo al mes, hasta 50 libros, cuaderno, rachas, 3 listas y un bingo.</p>
            </article>
            <article className="koa-card">
              <h3 className="text-2xl my-2 tracking-tight">Pro · 7 USD al mes</h3>
              <p className="koa-muted">Oráculo ilimitado, bingos, Adviento completo y biblioteca sin límite. También 70 USD al año.</p>
              <Link to="/pro" className="koa-button mt-4">Ver planes</Link>
            </article>
          </div>
        </section>

        <section className="lp-final">
          <img src="/koa/celebrate.webp" alt="" width={180} height={180} className="lp-final-koa" />
          <h2 className="lp-display lp-display-md">Una historia para quien eres hoy.</h2>
          <p className="koa-muted mt-4 max-w-lg mx-auto">Registra tus avances y celebra tu constancia. Si necesitas una pausa, tu biblioteca sigue aquí.</p>
          <a href="#oraculo-demo" className="koa-button mt-7">
            Elegir con Koa <ArrowRight size={18} />
          </a>
        </section>
      </main>
      <footer className="koa-footer">
        <span>Lee con Koa · Un producto de Ferova</span>
        <a href="https://ferova.com.co" rel="noopener">Ferova</a>
        <Link to="/que-es-lee-con-koa">Qué es Lee con Koa</Link>
        <Link to="/que-libro-leer-segun-tu-estado-de-animo">Qué libro leer</Link>
        <Link to="/blog/mejores-recomendadores-libros-ia">Comparativa de recomendadores con IA</Link>
        <Link to="/faq">Preguntas y contacto</Link>
        <Link to="/privacidad">Tratamiento de datos</Link>
      </footer>
    </div>
  );
}
