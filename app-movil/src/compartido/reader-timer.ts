// Copia de src/lib/reader-timer.ts. No editar aquí: cambia el original y ejecuta «npm run compartido».
export type TimerDraft = {
  id: string;
  bookId: string;
  cycle: number;
  from: number;
  elapsed: number;
  runningSince: number | null;
  page: string;
  note: string;
  /** Ya está igual en la cuenta. */
  synced?: boolean;
  /** Cambió en este equipo y falta guardarlo en la cuenta. */
  dirty?: boolean;
};
export function elapsedMs(d: TimerDraft, now = Date.now()) {
  return Math.min(
    86_400_000,
    Math.max(0, d.elapsed + (d.runningSince === null ? 0 : Math.max(0, now - d.runningSince))),
  );
}
export function pauseTimer(d: TimerDraft, now = Date.now()): TimerDraft {
  return { ...d, elapsed: elapsedMs(d, now), runningSince: null };
}
export function parseTimer(raw: string | null, bookId: string, cycle: number): TimerDraft | null {
  try {
    const d = JSON.parse(raw ?? "null");
    if (
      !d ||
      d.bookId !== bookId ||
      d.cycle !== cycle ||
      !Number.isFinite(d.elapsed) ||
      d.elapsed < 0 ||
      !Number.isInteger(d.from) ||
      d.from < 0 ||
      typeof d.id !== "string" ||
      typeof d.page !== "string" ||
      typeof d.note !== "string" ||
      (d.runningSince !== null && !Number.isFinite(d.runningSince))
    )
      return null;
    return d;
  } catch {
    return null;
  }
}

/** Sesión en curso guardada en la cuenta; el tiempo ya viene calculado por el servidor. */
export type CloudSession = {
  id: string;
  book_id: string;
  cycle: number;
  from_page: number;
  elapsed_ms: number;
  running: boolean;
};
/**
 * Decide entre lo que hay en este equipo y lo que hay en la cuenta.
 * `draft: null` = empezar de cero; `push` = lo de este equipo aún falta por guardar en la cuenta.
 */
export function reconcile(
  local: TimerDraft | null,
  cloud: CloudSession | null,
  now = Date.now(),
): { draft: TimerDraft | null; push: boolean } {
  // Sin sincronizar: un cambio hecho sin conexión o un temporizador de antes de esta función.
  const pending =
    local && !local.synced && (local.dirty || local.elapsed > 0 || local.runningSince !== null)
      ? local
      : null;
  if (pending && (!cloud || cloud.id === pending.id || elapsedMs(pending, now) >= cloud.elapsed_ms))
    return { draft: pending, push: true };
  if (cloud) {
    const mine = local?.id === cloud.id ? local : null;
    return {
      draft: {
        id: cloud.id,
        bookId: cloud.book_id,
        cycle: cloud.cycle,
        from: cloud.from_page,
        elapsed: cloud.elapsed_ms,
        runningSince: cloud.running ? now : null,
        // La página y la nota a medio escribir se quedan en el equipo donde se escribieron.
        page: mine?.page ?? String(cloud.from_page),
        note: mine?.note ?? "",
        synced: true,
      },
      push: false,
    };
  }
  // Estuvo en la cuenta y ya no está: se cerró o se descartó en otro equipo.
  return { draft: local?.synced ? null : local, push: false };
}
