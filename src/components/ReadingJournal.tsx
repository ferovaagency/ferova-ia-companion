import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { Book } from "@/types";
import { localDay, readingStreak } from "@/lib/reading";
import { Link } from "@tanstack/react-router";
import { usePlan } from "@/hooks/use-plan";
import { FREE_LIMITS } from "@/lib/plans";
import { CheckCircle2, ChevronDown, Flame, History, Pencil } from "lucide-react";
import { BookCover } from "@/components/BookCover";
// Días guardados como AAAA-MM-DD: se muestran con el formato local (en UTC para no correr el día).
const formatDay = (iso: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Intl.DateTimeFormat("es", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) : iso;

export type Session = Tables<"reading_sessions">;
export type Completion = Tables<"completed_readings">;
type Draft = { day: string; minutes: number | null; note: string };
const field = "block w-full border border-border bg-background p-2 rounded-xl";
export function SessionForm({
  book,
  entry,
  onSaved,
  onClose,
}: {
  book: Book;
  entry?: Session;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<Draft>({
    day: entry?.day ?? localDay(),
    minutes: entry?.minutes ?? null,
    note: entry?.note ?? "",
  });
  const [page, setPage] = useState("");
  const [percent, setPercent] = useState(false);
  const finalPage = percent ? Math.round((book.pages * Number(page)) / 100) : Number(page);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  async function save(remove = false) {
    if (remove && !confirm("¿Eliminar esta sesión y descontar sus páginas?")) return;
    setBusy(true);
    setError("");
    try {
      const common = {
        p_day: draft.day,
        p_zone: zone,
        p_minutes: draft.minutes as number,
        p_note: draft.note,
      };
      const { error } = entry
        ? await supabase.rpc("revise_session", { ...common, p_id: entry.id, p_remove: remove })
        : await supabase.rpc("record_reading", {
            ...common,
            p_book: book.id,
            p_from: book.current_page,
            p_cycle: book.reading_cycle,
            p_to: finalPage,
          });
      if (error) throw Error(error.message);
      await onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar. Inténtalo otra vez.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="space-y-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <h2 className="font-serif font-bold text-xl">
        {entry ? "Editar sesión" : "Actualizar progreso"}
      </h2>
      <p>{book.title}</p>
      {!entry && (
        <>
          <p>Vas por la página {book.current_page}.</p>
          {book.pages > 0 && (
            <label>
              Registrar por
              <select
                className={field}
                value={percent ? "percent" : "page"}
                onChange={(e) => {
                  setPercent(e.target.value === "percent");
                  setPage("");
                }}
              >
                <option value="page">Página</option>
                <option value="percent">Porcentaje</option>
              </select>
            </label>
          )}
          <label className="block">
            {percent ? "Porcentaje alcanzado" : "Página alcanzada"}
            <input
              autoFocus
              required
              className={field}
              type="number"
              min={percent ? 0 : book.current_page + 1}
              max={percent ? 100 : book.pages || undefined}
              step={percent ? "0.1" : "1"}
              value={page}
              onChange={(e) => setPage(e.target.value)}
            />
          </label>
          {percent && page && (
            <p>
              Equivale a la página {finalPage} de {book.pages}.
            </p>
          )}
        </>
      )}
      <label className="block">
        Fecha de lectura
        <input
          className={field}
          type="date"
          required
          max={localDay()}
          value={draft.day}
          onChange={(e) => setDraft({ ...draft, day: e.target.value })}
        />
      </label>
      <label className="block">
        Minutos de lectura (opcional)
        <input
          type="number"
          className={field}
          min="1"
          max="1440"
          value={draft.minutes ?? ""}
          onChange={(e) =>
            setDraft({ ...draft, minutes: e.target.value ? Number(e.target.value) : null })
          }
        />
      </label>
      <label className="block">
        Nota privada (opcional)
        <textarea
          className={field}
          maxLength={2000}
          value={draft.note}
          onChange={(e) => setDraft({ ...draft, note: e.target.value })}
        />
      </label>
      <div className="flex gap-4">
        <button
          className="koa-button px-4 py-2 rounded-xl"
          disabled={busy || (!entry && finalPage <= book.current_page)}
        >
          Guardar
        </button>
        {entry && (
          <button type="button" disabled={busy} onClick={() => save(true)}>
            Eliminar sesión
          </button>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export function ReadingJournal({
  sessions,
  completed,
  books,
  edit,
}: {
  sessions: Session[];
  completed: Completion[];
  books: Book[];
  edit: (s: Session) => void;
}) {
  const [today, setToday] = useState(localDay);
  useEffect(() => {
    const id = setInterval(() => setToday(localDay()), 30000);
    return () => clearInterval(id);
  }, []);
  const days = [
    ...sessions.map((s) => s.day),
    ...completed.flatMap((r) => (r.streak_day ? [r.streak_day] : [])),
  ];
  const streak = readingStreak(days, today);
  const { isFree } = usePlan();
  // Plan gratis: el historial muestra los últimos 6 meses; nada se borra y la racha usa todo.
  const historyFrom = (() => {
    const d = new Date(today + "T12:00:00");
    d.setMonth(d.getMonth() - FREE_LIMITS.historyMonths);
    return localDay(d);
  })();
  const hidden = isFree ? sessions.filter((s) => s.day < historyFrom).length : 0;
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(20);
  const [selectedDay, setSelectedDay] = useState("");
  const visibleCompletions = selectedDay
    ? completed.filter(
        (r) =>
          (r.streak_day ?? (r.finished_at && localDay(new Date(r.finished_at)))) === selectedDay,
      )
    : completed;
  const shown = isFree ? sessions.filter((s) => s.day >= historyFrom) : sessions;
  const visible = selectedDay ? shown.filter((s) => s.day === selectedDay) : shown;
  const byId = new Map(books.map((b) => [b.id, b]));
  const done = days.includes(today);
  const unique = [...new Set(days)].sort();
  // Mejor racha: la serie más larga de días consecutivos con avance.
  let best = 0;
  let run = 0;
  let prev = NaN;
  for (const d of unique) {
    const n = Date.parse(d + "T00:00:00Z") / 86400000;
    run = n === prev + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = n;
  }
  const monthDays = unique.filter((d) => d.slice(0, 7) === today.slice(0, 7)).length;
  const strip = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(today + "T12:00:00");
    date.setDate(date.getDate() - 13 + index);
    const day = localDay(date);
    return { day, weekday: date.toLocaleDateString("es", { weekday: "narrow" }), num: date.getDate() };
  });
  const relative = (day: string) => {
    if (day === today) return "Hoy";
    const y = new Date(today + "T12:00:00");
    y.setDate(y.getDate() - 1);
    if (day === localDay(y)) return "Ayer";
    return formatDay(day);
  };
  // Historial agrupado por día (sesiones y libros terminados), del más reciente al más antiguo.
  type Entry = { kind: "session"; s: Session } | { kind: "done"; r: Completion };
  const entries: { day: string; e: Entry }[] = [
    ...visible.slice(0, limit).map((s) => ({ day: s.day, e: { kind: "session" as const, s } })),
    ...visibleCompletions.map((r) => ({ day: r.streak_day ?? (r.finished_at ? localDay(new Date(r.finished_at)) : ""), e: { kind: "done" as const, r } })),
  ].sort((a, b) => (a.day < b.day ? 1 : -1));
  const groups: { day: string; items: Entry[] }[] = [];
  for (const { day, e } of entries) {
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.items.push(e);
    else groups.push({ day, items: [e] });
  }
  return (
    <div className="space-y-4">
      <section className={`koa-streak ${done ? "lit" : ""}`} aria-labelledby="streak-title">
        <div className="koa-streak-main">
          <div className="koa-streak-flame" aria-hidden="true">
            <Flame size={44} strokeWidth={1.8} />
          </div>
          <div>
            <h2 id="streak-title" className="sr-only">Racha de lectura</h2>
            <p className="koa-streak-num">
              {streak}
              <span>{streak === 1 ? "día seguido" : "días seguidos"}</span>
            </p>
            <p className={`koa-streak-status ${done ? "ok" : "todo"}`}>
              {done ? <><CheckCircle2 size={15} aria-hidden="true" /> Hoy ya cuenta</> : <><Flame size={15} aria-hidden="true" /> Lee hoy para no cortarla</>}
            </p>
          </div>
        </div>
        <dl className="koa-streak-stats">
          <div><dt>Mejor racha</dt><dd>{best} {best === 1 ? "día" : "días"}</dd></div>
          <div><dt>Este mes</dt><dd>{monthDays} {monthDays === 1 ? "día" : "días"}</dd></div>
        </dl>
        <div className="koa-streak-strip" role="list" aria-label="Últimos 14 días">
          {strip.map(({ day, weekday, num }) => {
            const on = days.includes(day);
            return (
              <button key={day} type="button" role="listitem" className={`koa-streak-day ${on ? "on" : ""} ${day === today ? "today" : ""}`}
                aria-label={formatDay(day) + (on ? ", con avance" : ", sin avance")}
                onClick={() => { setSelectedDay(day); setOpen(true); }}>
                <small>{weekday}</small>
                <span>{on ? <Flame size={14} aria-hidden="true" /> : num}</span>
              </button>
            );
          })}
        </div>
        <p className="koa-streak-help">Suma un día al guardar un avance de páginas o al terminar un libro que estabas leyendo. Cada fecha cuenta una vez.</p>
      </section>

      <section className="koa-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="koa-history-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
            <History size={18} aria-hidden="true" />
            <span>Historial de lectura</span>
            <ChevronDown size={16} aria-hidden="true" className={open ? "rotate-180 transition-transform" : "transition-transform"} />
          </button>
          {open && (
            <div className="flex items-center gap-2">
              <label className="sr-only" htmlFor="history-day">Consultar por fecha</label>
              <input id="history-day" type="date" className="koa-field !min-h-10 !py-1.5 w-auto" value={selectedDay} max={today} onChange={(e) => setSelectedDay(e.target.value)} />
              {selectedDay && <button type="button" className="koa-secondary !min-h-10" onClick={() => setSelectedDay("")}>Ver todo</button>}
            </div>
          )}
        </div>
        {open && (
          <div className="mt-4">
            {hidden > 0 && (
              <p className="text-sm mb-3 koa-muted">
                Ves los últimos {FREE_LIMITS.historyMonths} meses. Tienes {hidden} {hidden === 1 ? "sesión anterior guardada" : "sesiones anteriores guardadas"}: <Link to="/pro" className="underline">verlas con Pro</Link>.
              </p>
            )}
            {sessions.length === 0 && completed.length === 0 && <p className="koa-muted text-sm">Aquí aparecerá tu primera sesión cuando guardes un avance.</p>}
            {selectedDay && !groups.length && <p className="koa-muted text-sm">Sin lecturas registradas ese día.</p>}
            <ol className="koa-timeline">
              {groups.map((g) => (
                <li key={g.day}>
                  <p className="koa-timeline-day">{g.day ? relative(g.day) : "Fecha desconocida"}</p>
                  <ul className="space-y-2">
                    {g.items.map((item) => {
                      const book = byId.get(item.kind === "session" ? item.s.book_id : item.r.book_id);
                      return item.kind === "session" ? (
                        <li key={item.s.id} className="koa-timeline-item">
                          {book && <BookCover book={book} className="w-9 h-[54px] text-[8px]" />}
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm break-words line-clamp-2">{book?.title ?? "Libro"}</p>
                            <p className="text-xs koa-muted tabular-nums">
                              Págs. {item.s.from_page + 1}–{item.s.to_page}
                              {item.s.minutes ? ` · ${item.s.minutes} min` : ""}
                              {item.s.cycle > 1 ? ` · relectura ${item.s.cycle}` : ""}
                            </p>
                            {item.s.note && <p className="text-xs mt-1 break-words">{item.s.note}</p>}
                          </div>
                          <button type="button" className="koa-icon !w-10 !h-10" aria-label={`Editar sesión de ${book?.title ?? "este libro"}`} onClick={() => edit(item.s)}>
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                        </li>
                      ) : (
                        <li key={item.r.book_id + item.r.cycle} className="koa-timeline-item done">
                          {book && <BookCover book={book} className="w-9 h-[54px] text-[8px]" />}
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm break-words line-clamp-2">{book?.title ?? "Libro"}</p>
                            <p className="text-xs koa-timeline-done"><CheckCircle2 size={13} aria-hidden="true" /> Terminado{item.r.cycle > 1 ? ` · lectura ${item.r.cycle}` : ""}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>
            {limit < visible.length && (
              <button type="button" className="koa-secondary mt-4 w-full" onClick={() => setLimit(limit + 20)}>Ver más sesiones</button>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
