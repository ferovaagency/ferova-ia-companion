import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Book } from "@/types";
import { koaDb } from "@/lib/koa-data";
import { localDay } from "@/lib/reading";
import { elapsedMs, parseTimer, pauseTimer, reconcile, type TimerDraft } from "@/lib/reader-timer";

async function cloudSessions() {
  const { data, error } = await koaDb.rpc("reader_session_list");
  if (error) throw error;
  return data ?? [];
}
/** Para abrir la pantalla en el libro que se está leyendo. Si falla, no impide leer. */
export function useActiveSessions() {
  return useQuery({ queryKey: ["koa-active-sessions"], queryFn: cloudSessions, staleTime: 0, retry: false });
}

export type CloseInput = { page: number; minutes: number; note: string; finish: boolean };

/**
 * Cronómetro de un libro. Responde al instante en este equipo y se guarda en la cuenta;
 * sin conexión sigue contando aquí y se guarda al volver.
 */
export function useReadingSession(book: Book, userId: string) {
  const key = `koa-timer:${userId}:${book.id}:${book.reading_cycle}`;
  const fresh = useCallback(
    (from = book.current_page): TimerDraft => ({
      id: crypto.randomUUID(),
      bookId: book.id,
      cycle: book.reading_cycle,
      from,
      elapsed: 0,
      runningSince: null,
      page: String(from),
      note: "",
    }),
    [book.id, book.reading_cycle, book.current_page],
  );
  const [draft, setDraft] = useState<TimerDraft>(() => {
    try {
      return parseTimer(localStorage.getItem(key), book.id, book.reading_cycle) ?? fresh();
    } catch {
      return fresh();
    }
  });
  const [now, setNow] = useState(Date.now());
  const [ready, setReady] = useState(false);
  const [deviceOnly, setDeviceOnly] = useState(false);
  const [storageError, setStorageError] = useState("");
  const current = useRef(draft);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const closing = useRef(false);

  const write = useCallback(
    (next: TimerDraft) => {
      current.current = next;
      setDraft(next);
      setNow(Date.now());
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        setStorageError("No se pudo guardar el borrador en este dispositivo. Mantén esta pestaña abierta.");
      }
    },
    [key],
  );

  /** Guarda en la cuenta el último estado; en fila, para que "empezar" y "pausar" no se crucen. */
  const push = useCallback(() => {
    const run = async () => {
      const d = current.current;
      if (!d.dirty) return;
      try {
        const { data, error } = await koaDb.rpc("reader_session_put", {
          p_id: d.id,
          p_book: d.bookId,
          p_cycle: d.cycle,
          p_from: d.from,
          p_elapsed: Math.floor(elapsedMs(d)),
          p_running: d.runningSince !== null,
        });
        if (error) throw error;
        setDeviceOnly(false);
        const latest = current.current;
        if (latest.id !== d.id) return;
        if (data === false) write(fresh());
        else if (latest.elapsed === d.elapsed && latest.runningSince === d.runningSince && latest.from === d.from)
          write({ ...latest, dirty: false, synced: true });
      } catch {
        setDeviceOnly(true);
      }
    };
    queue.current = queue.current.then(run);
    return queue.current;
  }, [fresh, write]);

  const apply = useCallback(
    (next: TimerDraft) => {
      write({ ...next, dirty: true, synced: false });
      void push();
    },
    [push, write],
  );

  const sync = useCallback(async () => {
    await queue.current;
    if (closing.current) return;
    const before = current.current;
    try {
      const cloud = (await cloudSessions()).find((s) => s.book_id === book.id && s.cycle === book.reading_cycle);
      // Si tocaste un botón mientras llegaba la respuesta, manda lo que acabas de hacer.
      if (current.current !== before || closing.current) return;
      setDeviceOnly(false);
      const { draft: next, push: pending } = reconcile(before, cloud ?? null);
      if (pending && next) apply(next);
      else if (next !== before) write(next ?? fresh());
    } catch {
      setDeviceOnly(true);
    }
  }, [apply, book.id, book.reading_cycle, fresh, write]);

  const syncRef = useRef(sync);
  syncRef.current = sync;
  useEffect(() => {
    let live = true;
    void syncRef.current().finally(() => {
      if (live) setReady(true);
    });
    const back = () => {
      if (document.visibilityState === "visible") void syncRef.current();
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    window.addEventListener("online", back);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      live = false;
      clearInterval(tick);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
      window.removeEventListener("online", back);
    };
  }, []);

  // El libro avanzó por otro lado (biblioteca, otro equipo) y aquí no hay tiempo contado: se parte de ahí.
  useEffect(() => {
    const d = current.current;
    if (d.elapsed === 0 && d.runningSince === null && d.from !== book.current_page)
      write({ ...d, from: book.current_page, page: String(book.current_page) });
  }, [book.current_page, write]);

  const start = useCallback(() => {
    const d = current.current;
    if (d.runningSince !== null) return;
    apply({ ...d, runningSince: Date.now() });
  }, [apply]);
  const pause = useCallback(() => {
    if (current.current.runningSince !== null) apply(pauseTimer(current.current));
  }, [apply]);
  /** Página y nota a medio escribir: solo en este equipo. */
  const edit = useCallback((part: Partial<Pick<TimerDraft, "page" | "note">>) => write({ ...current.current, ...part }), [write]);
  const rebase = useCallback(
    () => apply({ ...current.current, from: book.current_page, page: String(book.current_page) }),
    [apply, book.current_page],
  );
  const discard = useCallback(async () => {
    const id = current.current.id;
    write(fresh());
    await queue.current;
    const { error } = await koaDb.rpc("reader_session_discard", { p_id: id });
    if (error) setDeviceOnly(true);
  }, [fresh, write]);

  /** Registra la lectura. Repetir el mismo cierre no la duplica (recibo por id de sesión). */
  const close = useCallback(
    async ({ page, minutes, note, finish }: CloseInput, resume = false) => {
      closing.current = true;
      try {
        await queue.current;
        const d = current.current;
        const to = finish ? book.pages || Math.max(book.current_page, page) : page;
        const { error } = await koaDb.rpc("close_reader_session", {
          p_id: d.id,
          p_book: book.id,
          p_cycle: book.reading_cycle,
          p_from: d.from,
          p_to: to,
          p_minutes: minutes,
          p_day: localDay(),
          p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          p_note: note,
          p_finish: finish,
        });
        if (error) throw error;
        const next = fresh(to);
        if (resume && !finish && !(book.pages > 0 && to >= book.pages)) apply({ ...next, runningSince: Date.now() });
        else write(next);
      } finally {
        closing.current = false;
      }
    },
    [apply, book, fresh, write],
  );

  return {
    draft,
    elapsed: elapsedMs(draft, now),
    now,
    running: draft.runningSince !== null,
    ready,
    deviceOnly,
    storageError,
    stale: book.current_page !== draft.from,
    start,
    pause,
    edit,
    rebase,
    discard,
    close,
  };
}
export type ReadingSessionState = ReturnType<typeof useReadingSession>;
