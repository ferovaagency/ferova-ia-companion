import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { currentUser, useReader } from "@/hooks/use-reader";
import { useActiveSessions, useReadingSession } from "@/hooks/use-reading-session";
import { supabase } from "@/integrations/supabase/client";
import { userError } from "@/lib/koa-data";
import { localDay } from "@/lib/reading";
import type { Book } from "@/types";
import { BookCover } from "@/components/BookCover";
import { FinishedReview } from "@/components/koa/FinishedReview";
import { SessionClose } from "@/components/koa/SessionClose";
import { Empty, ErrorNotice, Loading } from "@/components/koa/UI";
import { ReadingTrail } from "@/components/ui/reading-trail";

type Action = "iniciar" | "pausar" | "terminar";
export const Route = createFileRoute("/_authenticated/ahora")({
  // Los accesos directos del icono (y la app Atajos del iPhone) abren /ahora?accion=…
  validateSearch: (s: Record<string, unknown>): { accion?: Action } => ({
    accion: s.accion === "iniciar" || s.accion === "pausar" || s.accion === "terminar" ? s.accion : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Leer ahora — Lee con Koa" },
      { name: "robots", content: "noindex" },
      { name: "apple-mobile-web-app-title", content: "Leer ahora" },
    ],
    links: [
      { rel: "manifest", href: "/leer-ahora.webmanifest" },
      { rel: "apple-touch-icon", href: "/koa/apple-touch-icon.png" },
    ],
  }),
  component: QuickPage,
});

function QuickPage() {
  const { data: books = [], isLoading, error, refetch } = useReader();
  const active = useActiveSessions();
  const user = useQuery({ queryKey: ["koa-quick-user"], queryFn: currentUser, staleTime: Infinity });
  const [selected, setSelected] = useState("");
  const [finished, setFinished] = useState<Book | null>(null);
  // Al volver a la pantalla, el libro pudo avanzar desde otro equipo.
  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible") void refetch(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [refetch]);
  const reading = books.filter((b) => b.status === "READING");
  const book = reading.find((b) => b.id === selected) ?? reading.find((b) => b.id === active.data?.[0]?.book_id) ?? reading[0];
  if (isLoading || active.isLoading || user.isLoading) return <Loading />;
  const failed = error ?? user.error;
  if (failed || !user.data) return <ErrorNotice>{userError(failed)}</ErrorNotice>;
  return (
    <main className="space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="text-base font-semibold">Leer ahora</h1>
        <Link to="/library" className="koa-muted text-sm underline">Mi biblioteca</Link>
      </header>
      {!book ? (
        <Empty title="Elige una historia para empezar">
          <Link to="/library" className="koa-button mt-4">Ir a mi biblioteca</Link>
        </Empty>
      ) : (
        <>
          {reading.length > 1 && (
            <label className="koa-label">
              Libro
              <select className="koa-field mt-2" value={book.id} onChange={(e) => setSelected(e.target.value)}>
                {reading.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
              </select>
            </label>
          )}
          <QuickSession
            key={`${book.id}-${book.reading_cycle}`}
            book={book}
            userId={user.data.id}
            refresh={async () => {
              const { data: fresh } = await refetch();
              const now = fresh?.find((b) => b.id === book.id);
              if (now?.status === "READ") setFinished(now);
            }}
          />
        </>
      )}
      {finished && <FinishedReview key={finished.id} book={finished} onClose={() => setFinished(null)} onSaved={async () => { await refetch(); }} />}
      <InstallHelp />
    </main>
  );
}

function QuickSession({ book, userId, refresh }: { book: Book; userId: string; refresh: () => Promise<void> }) {
  const session = useReadingSession(book, userId);
  const { elapsed, running, ready } = session;
  const { accion } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [closing, setClosing] = useState(false);
  const [page, setPage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const done = useRef(false);
  const { start, pause } = session;
  useEffect(() => {
    if (!accion) { done.current = false; return; }
    if (!ready || done.current) return;
    done.current = true;
    if (accion === "iniciar") start();
    else {
      pause();
      if (accion === "terminar") setClosing(true);
    }
    // Se quita de la dirección para que recargar no repita la acción.
    void navigate({ search: {}, replace: true });
  }, [accion, ready, start, pause, navigate]);

  const next = Number(page);
  const valid = Number.isInteger(next) && next > book.current_page && (book.pages <= 0 || next <= book.pages);
  async function addProgress() {
    setBusy(true); setError(""); setMessage("");
    try {
      if (elapsed > 0) {
        // El tramo leído queda registrado con su tiempo, y si estabas leyendo el cronómetro sigue desde cero.
        await session.close({ page: next, minutes: Math.min(1440, Math.max(1, Math.ceil(elapsed / 60000))), note: "", finish: false }, running);
      } else {
        const { error } = await supabase.rpc("record_reading", {
          p_book: book.id, p_cycle: book.reading_cycle, p_from: book.current_page, p_to: next,
          p_day: localDay(), p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          p_minutes: null as unknown as number, p_note: "",
        });
        if (error) throw error;
      }
      setPage("");
      setMessage(`Guardado: vas en la página ${next}.`);
      await refresh();
    } catch (e) { setError(userError(e)); }
    finally { setBusy(false); }
  }
  const total = Math.floor(elapsed / 1000);
  const hours = Math.floor(total / 3600), mins = Math.floor(total / 60) % 60, secs = total % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return (
    <section className="koa-card text-center">
      <div className="flex items-center gap-4 text-left">
        <BookCover book={book} className="w-14 h-20 shrink-0" />
        <div className="min-w-0">
          <h2>{book.title}</h2>
          <p className="koa-muted">{book.author}</p>
        </div>
      </div>
      <ReadingTrail size="sm" current={book.current_page} total={book.pages} className="mt-4" />
      <div className="koa-timer" role="timer" aria-label={`${hours * 60 + mins} minutos y ${secs} segundos`}>
        {hours > 0 && `${hours}:`}{two(mins)}:{two(secs)}
      </div>
      <p className="koa-muted mb-4" role="status">{running ? "Leyendo" : elapsed ? "En pausa" : "Cuando quieras"}</p>
      <div className="koa-quick-actions">
        <button className="koa-button" disabled={!ready || busy} onClick={() => { setMessage(""); if (running) pause(); else start(); }}>
          {running ? "Pausar" : elapsed ? "Continuar" : "Iniciar"}
        </button>
        <button className="koa-secondary" disabled={!ready || busy || elapsed === 0} onClick={() => { pause(); setClosing(true); }}>Terminar</button>
      </div>
      <form className="koa-quick-progress" onSubmit={(e) => { e.preventDefault(); if (valid && !busy) void addProgress(); }}>
        <label className="koa-label text-left">
          Voy en la página
          <input className="koa-field" type="number" inputMode="numeric" min={book.current_page + 1} max={book.pages || undefined} placeholder={String(book.current_page)} value={page} onChange={(e) => setPage(e.target.value)} />
        </label>
        <button className="koa-secondary" disabled={!ready || !valid || busy}>{busy ? "Guardando…" : "Guardar"}</button>
      </form>
      {message && <p role="status" className="mt-3 text-sm">{message}</p>}
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {session.storageError && <ErrorNotice>{session.storageError}</ErrorNotice>}
      {session.deviceOnly && (
        <p role="status" className="koa-muted text-xs mt-4">Sin conexión con tu cuenta: el tiempo sigue contando en este equipo y se guardará al volver.</p>
      )}
      {elapsed > 0 && (
        <button className="text-xs underline mt-4 koa-muted" disabled={busy} onClick={() => { if (confirm("¿Descartar este tiempo? Tu historial guardado no cambia.")) void session.discard(); }}>
          Descartar este tiempo
        </button>
      )}
      {closing && (
        <SessionClose book={book} session={session} onClose={() => setClosing(false)} onSaved={async () => { setClosing(false); setMessage("Tu sesión quedó guardada."); await refresh(); }} />
      )}
    </section>
  );
}

function InstallHelp() {
  const [installed] = useState(() => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);
  if (installed) return null;
  return (
    <details className="koa-card text-sm">
      <summary className="cursor-pointer font-semibold">Ponla como icono en tu celular</summary>
      <p className="mt-3"><strong>iPhone:</strong> abre esta página en Safari, toca Compartir y elige «Agregar a inicio».</p>
      <p className="mt-2"><strong>Android:</strong> en Chrome, toca el menú ⋮ y elige «Agregar a la pantalla principal». Si mantienes presionado el icono, verás Empezar, Pausar y Terminar.</p>
      <p className="koa-muted mt-2">El cronómetro es el mismo en todos tus equipos: puedes empezar en uno y pausar en otro.</p>
    </details>
  );
}
