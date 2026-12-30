import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useReader, currentUser } from "@/hooks/use-reader";
import type { Book } from "@/types";
import { userError } from "@/lib/koa-data";
import { useActiveSessions, useReadingSession } from "@/hooks/use-reading-session";
import { SessionClose } from "@/components/koa/SessionClose";
import {
  PageTitle,
  Koa,
  KoaMessage,
  Loading,
  ErrorNotice,
  Empty,
} from "@/components/koa/UI";
import { BookCover } from "@/components/BookCover";
import { Soundscape } from "@/components/koa/Soundscape";
import { Chat } from "@/components/koa/Chat";
import { FinishedReview } from "@/components/koa/FinishedReview";
import { ReadingTrail } from "@/components/ui/reading-trail";
export const Route = createFileRoute("/_authenticated/read")({
  validateSearch: (s: Record<string, unknown>): { book?: string } => ({
    book: typeof s.book === "string" ? s.book : undefined,
  }),
  head: () => ({
    meta: [{ title: "Tu sesión de lectura — Lee con Koa" }, { name: "description", content: "Acompaña tu sesión y registra progreso real." }, { property: "og:title", content: "Leer — Lee con Koa" }, { property: "og:description", content: "Una sesión para tus páginas, a tu ritmo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }],
  }),
  component: ReadPage,
});
function ReadPage() {
  const { data: books = [], isLoading, error, refetch } = useReader();
  const { data: active } = useActiveSessions();
  const { book: id } = Route.useSearch();
  const [selected, setSelected] = useState(id ?? "");
  const [userId, setUserId] = useState("");
  const [finished, setFinished] = useState<Book | null>(null);
  useEffect(() => {
    void currentUser().then((u) => setUserId(u.id));
  }, []);
  const reading = books.filter((b) => b.status === "READING");
  const book = reading.find((b) => b.id === selected) ?? reading.find((b) => b.id === active?.[0]?.book_id) ?? reading[0];
  if (isLoading || !userId) return <Loading />;
  if (error) return <ErrorNotice>{userError(error)}</ErrorNotice>;
  return (
    <>
      <PageTitle eyebrow="Un momento para tus páginas" title="Tu sesión consciente">
        Lee tu libro físico o digital. Koa te acompaña a registrar el camino.
      </PageTitle>
      {!book ? (
        <Empty title="Elige una historia para empezar">
          <Link to="/discover" className="koa-button mt-4">
            Encontrar mi próxima lectura
          </Link>
          <Link to="/library" className="koa-secondary ml-2 mt-4">
            Ir a mi biblioteca
          </Link>
        </Empty>
      ) : (
        <>
          <label className="koa-label max-w-md mb-6">
            Lectura en curso
            <select
              className="koa-field mt-2"
              value={book.id}
              onChange={(e) => setSelected(e.target.value)}
            >
              {reading.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <ReadingSession
            key={`${book.id}-${book.reading_cycle}`}
            book={book}
            userId={userId}
            refresh={async () => {
              // Al terminarse, el libro sale de esta lista: la ventana de opinión vive aquí.
              const { data: fresh } = await refetch();
              const now = fresh?.find((b) => b.id === book.id);
              if (now?.status === "READ") setFinished(now);
            }}
          />
        </>
      )}
      {finished && (
        <FinishedReview
          key={finished.id}
          book={finished}
          onClose={() => setFinished(null)}
          onSaved={async () => {
            await refetch();
          }}
        />
      )}
    </>
  );
}
function ReadingSession({
  book,
  userId,
  refresh,
}: {
  book: Book;
  userId: string;
  refresh: () => Promise<void>;
}) {
  const session = useReadingSession(book, userId);
  const { elapsed, now, running } = session;
  const [summary, setSummary] = useState(false);
  const [success, setSuccess] = useState(false);
  const [breathing, setBreathing] = useState<number | null>(null);
  const mins = Math.floor(elapsed / 60000);
  const secs = Math.floor(elapsed / 1000) % 60;
  return (
    <>
      <div className="grid lg:grid-cols-[.85fr_1.15fr] gap-6">
        <section className="koa-card text-center">
          <div className="flex items-center gap-4 text-left">
            <BookCover book={book} className="w-16 h-24 shrink-0" />
            <div>
              <p className="koa-eyebrow">Lectura en curso</p>
              <h2>{book.title}</h2>
              <p className="koa-muted">{book.author}</p>
            </div>
          </div>
          <ReadingTrail current={book.current_page} total={book.pages} className="mt-6" />
          <div className="koa-timer" aria-label={`${mins} minutos y ${secs} segundos`}>
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
          <p className="koa-muted mb-5">
            {running
              ? "Tu tiempo entre páginas"
              : "A tu ritmo. Cuando quieras."}
          </p>
          <div className="flex justify-center flex-wrap gap-2">
            <button
              className="koa-button"
              disabled={!session.ready}
              onClick={() => {
                setSuccess(false);
                if (running) session.pause();
                else session.start();
              }}
            >
              {running ? "Pausar" : elapsed ? "Continuar" : "Empezar sesión"}
            </button>
            <button
              className="koa-secondary"
              onClick={() => {
                session.pause();
                setSummary(true);
              }}
            >
              Terminar y guardar
            </button>
          </div>
          <button
            className="text-xs underline mt-4 koa-muted"
            onClick={() => {
              if (confirm("¿Descartar este temporizador? Tu historial guardado no cambia."))
                void session.discard();
            }}
          >
            Descartar temporizador
          </button>
          {session.deviceOnly && (
            <p role="status" className="koa-muted text-xs mt-4">
              Sin conexión con tu cuenta: el tiempo sigue contando en este equipo y se guardará al volver.
            </p>
          )}
          <Link to="/ahora" className="text-xs underline mt-4 koa-muted block">
            Abrir la pantalla rápida para el celular
          </Link>
          <Soundscape />
        </section>
        <div className="space-y-5">
          <KoaMessage>
            El temporizador no marca tu racha. Al terminar, guarda hasta dónde llegaste o marca tu
            libro como leído.
          </KoaMessage>
          <section className="koa-card flex items-center gap-5">
            <Koa pose="meditate" className={`w-28 ${breathing ? "koa-breathe" : ""}`} />
            <div>
              <h2>Una pequeña pausa</h2>
              <p className="koa-muted my-3">
                {breathing
                  ? ["Inhala · 4 segundos", "Sostén · 4 segundos", "Exhala · 4 segundos"][
                      Math.floor(Math.max(0, now - breathing) / 4000) % 3
                    ]
                  : "Respira a tu ritmo antes de volver a la historia."}
              </p>
              <button
                className="koa-secondary"
                onClick={() => setBreathing(breathing ? null : Date.now())}
              >
                {breathing ? "Terminar pausa" : "Respirar con Koa"}
              </button>
            </div>
          </section>
          <div className="koa-card">
            <p className="koa-eyebrow">Una frase que quieres recordar</p>
            <h2>Deja una huella en tu cuaderno</h2>
            <p className="koa-muted my-3">
              Guarda una cita o una reflexión. Tu temporizador se conserva al cambiar de vista.
            </p>
            <Link className="koa-secondary" to="/notebook" search={{ book: book.id }}>
              Abrir mi cuaderno
            </Link>
          </div>
        </div>
      </div>
      <div className="mt-6">
        <Chat bookId={book.id} />
      </div>
      {success && (
        <div role="status" className="koa-message mt-6">
          <Koa pose="celebrate" className="w-20" />
          Tu sesión quedó guardada. Cada página suma a tu historia.
        </div>
      )}
      {session.storageError && <ErrorNotice>{session.storageError}</ErrorNotice>}
      {summary && (
        <SessionClose
          book={book}
          session={session}
          onClose={() => setSummary(false)}
          onSaved={async () => {
            setSummary(false);
            setSuccess(true);
            await refresh();
          }}
        />
      )}
    </>
  );
}
