import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "@tanstack/react-router";
import { Modal, ErrorNotice } from "./UI";
import { useConsent } from "./ConsentGate";
import { goalKey, saveGoal, useCompleted, useGoals } from "@/hooks/use-goal";
import { finishedInYear, shouldAskGoal, suggestGoal } from "@/lib/reading-goal";
import { PRIVACY_VERSION } from "@/lib/legal";
import { userError } from "@/lib/koa-data";

const SKIP = ["/onboarding", "/admin", "/pro"];
const seenKey = (year: number) => `koa-goal-asked-${year}`;

/** Con el año nuevo, pregunta por la meta de lectura y propone una según el año anterior. */
export function NewYearGoal() {
  const { pathname } = useLocation();
  const year = new Date().getFullYear();
  const { data } = useGoals();
  const consent = useConsent();
  const [closed, setClosed] = useState(() => {
    try { return localStorage.getItem(seenKey(year)) === "1"; } catch { return false; }
  });
  const ask = Boolean(data && !data.legacy && shouldAskGoal({ year, goals: data.goals, since: data.since }));
  // El permiso de datos va primero: nunca dos ventanas a la vez.
  if (closed || !ask || !data || consent.data?.privacy_version !== PRIVACY_VERSION || SKIP.some((p) => pathname.startsWith(p))) return null;
  const close = () => {
    setClosed(true);
    try { localStorage.setItem(seenKey(year), "1"); } catch { /* Sin almacenamiento se vuelve a preguntar. */ }
  };
  return <GoalDialog year={year} previous={data.goals.find((g) => g.year === year - 1)?.goal ?? null} userId={data.userId} onClose={close} />;
}

export function GoalDialog({ year, previous, userId, onClose }: { year: number; previous: number | null; userId: string; onClose: () => void }) {
  const cache = useQueryClient();
  const completed = useCompleted();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const read = completed.data ? finishedInYear(completed.data, year - 1) : null;
  const suggested = suggestGoal(read ?? 0, previous);
  const value = typed === "" ? suggested : Number(typed);
  const options = [...new Set([Math.max(1, Math.round(suggested * 0.75)), suggested, Math.min(999, Math.round(suggested * 1.25))])];
  return (
    <Modal title={`Tu meta de lectura para ${year}`} onClose={() => { if (!busy) onClose(); }}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError("");
        try { await saveGoal(year, value, userId); await cache.invalidateQueries({ queryKey: goalKey }); onClose(); }
        catch (err) { setError(userError(err)); setBusy(false); }
      }}>
        <div className="koa-message">
          <img src="/koa/celebrate.webp" alt="" />
          <p>
            {read === null ? "Un año nuevo de historias por delante." : read === 0
              ? `Empieza ${year}, un año nuevo de historias.`
              : <>En {year - 1} terminaste <strong>{read} {read === 1 ? "libro" : "libros"}</strong>{previous !== null && ` y tu meta era ${previous}`}. {previous !== null && read >= previous ? "¡Lo lograste!" : "Cada página cuenta."}</>}
          </p>
        </div>
        <p>Te propongo <strong>{suggested} {suggested === 1 ? "libro" : "libros"}</strong> para {year}. Puedes cambiarla cuando quieras.</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Metas sugeridas">
          {options.map((n) => <button key={n} type="button" className={`koa-chip ${value === n ? "active" : ""}`} aria-pressed={value === n} onClick={() => setTyped(String(n))}>{n} {n === 1 ? "libro" : "libros"}</button>)}
        </div>
        <label className="koa-label">Otra cantidad
          <input className="koa-field mt-2" type="number" inputMode="numeric" min={1} max={999} required value={typed === "" ? suggested : typed} onChange={(e) => setTyped(e.target.value === "" ? "0" : String(Number(e.target.value)))} />
        </label>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="flex flex-wrap gap-3">
          <button className="koa-button" disabled={busy || !Number.isInteger(value) || value < 1 || value > 999}>{busy ? "Guardando…" : `Guardar mi meta ${year}`}</button>
          <button type="button" className="koa-secondary" disabled={busy} onClick={onClose}>Ahora no</button>
        </div>
      </form>
    </Modal>
  );
}
