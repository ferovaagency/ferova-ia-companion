import { useState } from "react";
import type { Book } from "@/types";
import type { ReadingSessionState } from "@/hooks/use-reading-session";
import { userError } from "@/lib/koa-data";
import { ErrorNotice, Koa, Modal } from "./UI";

/** Cierre de la sesión: página, minutos y nota. Solo aquí queda registrada la lectura. */
export function SessionClose({ book, session, onClose, onSaved }: { book: Book; session: ReadingSessionState; onClose: () => void; onSaved: () => Promise<void> }) {
  const { draft, stale } = session;
  const [minutes, setMinutes] = useState(String(Math.min(1440, Math.max(1, Math.ceil(session.elapsed / 60000)))));
  const [finish, setFinish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const page = Number(draft.page), time = Number(minutes);
  const validPage = finish || (Number.isInteger(page) && page > book.current_page && (book.pages <= 0 || page <= book.pages));
  const validTime = Number.isInteger(time) && time >= 1 && time <= 1440;
  async function save() {
    setBusy(true);
    setError("");
    try {
      await session.close({ page, minutes: time, note: draft.note, finish });
      await onSaved();
    } catch (e) {
      setError(userError(e));
      setBusy(false);
    }
  }
  return (
    <Modal title="Tu momento entre páginas" onClose={() => { if (!busy) onClose(); }}>
      <Koa pose="meditate" className="w-24 mx-auto" />
      <p className="text-center">{book.title}</p>
      {stale && (
        <ErrorNotice>
          El progreso cambió desde que empezaste.{" "}
          <button className="underline" onClick={session.rebase}>Usar la página actual ({book.current_page})</button>
        </ErrorNotice>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="koa-label">
          Página alcanzada
          <input className="koa-field" type="number" inputMode="numeric" min={book.current_page} max={book.pages || undefined} disabled={finish} value={draft.page} onChange={(e) => session.edit({ page: e.target.value })} />
        </label>
        <label className="koa-label">
          Minutos leídos
          <input className="koa-field" type="number" inputMode="numeric" min={1} max={1440} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        </label>
      </div>
      <p className="koa-muted text-xs">Ibas en la página {book.current_page}{book.pages > 0 && ` de ${book.pages}`}. ¿Olvidaste pausar? Corrige los minutos.</p>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={finish} onChange={(e) => setFinish(e.target.checked)} />
        Terminé este libro
      </label>
      <label className="koa-label">
        ¿Con qué pensamiento cierras el libro?
        <textarea className="koa-field" maxLength={2000} value={draft.note} onChange={(e) => session.edit({ note: e.target.value })} />
      </label>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <button className="koa-button" disabled={busy || stale || !validPage || !validTime} onClick={() => void save()}>
        {busy ? "Guardando…" : "Guardar sesión y reposar"}
      </button>
      <p className="koa-muted text-xs">Registra un avance o termina el libro. Guardar varias veces el mismo cierre no duplica la sesión.</p>
    </Modal>
  );
}
