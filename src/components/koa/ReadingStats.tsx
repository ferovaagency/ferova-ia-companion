import { useState } from "react";
import type { Book } from "@/types";
import { useCompleted } from "@/hooks/use-goal";
import { localDay } from "@/lib/reading";
import { genreLeanings, monthlyCounts, MONTHS, readingYears, yearComparison } from "@/lib/reading-stats";
import { userError } from "@/lib/koa-data";
import { ErrorNotice } from "./UI";

const books = (n: number) => `${n} ${n === 1 ? "libro" : "libros"}`;

/** Libros por mes, comparación con el año anterior y géneros más leídos. */
export function ReadingStats({ shelf }: { shelf: Book[] }) {
  const { data: completed, error } = useCompleted();
  const today = localDay(new Date());
  const thisYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [active, setActive] = useState<number | null>(null);
  if (error) return <ErrorNotice>{userError(error)}</ErrorNotice>;
  if (!completed) return null;

  const now = monthlyCounts(completed, year);
  const before = monthlyCounts(completed, year - 1);
  const total = now.reduce((a, b) => a + b, 0);
  const { current, previous, partial } = yearComparison(completed, year, today);
  const diff = current - previous;
  const max = Math.max(4, ...now, ...before);
  const top = Math.ceil(max / 4) * 4;
  const ticks = [0, 1, 2, 3, 4].map((i) => (top / 4) * i);
  const undated = completed.filter((c) => !c.finished_at).length;
  const yearGenres = genreLeanings(shelf, completed, year);
  const allGenres = genreLeanings(shelf, completed, null);
  const genres = yearGenres.total ? yearGenres : allGenres;
  const shown = genres.rows.slice(0, 6);
  const rest = genres.rows.slice(6).reduce((n, r) => n + r.count, 0);
  const loved = [...genres.rows].filter((r) => r.stars !== null).sort((a, b) => b.stars! - a.stars!)[0];
  const best = Math.max(...now);
  const span = partial ? "a esta altura del año" : "en todo el año";

  return (
    <div className="grid gap-5 mt-5">
      <section className="dash-card" aria-labelledby="stats-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 id="stats-title" className="dash-card-title">Libros que terminaste cada mes</h3>
            <p className="koa-muted text-sm mt-1">
              <strong className="text-foreground">{books(total)}</strong> en {year}.{" "}
              {!previous && !current ? "" : !previous
                ? `Sin lecturas con fecha en ${year - 1} para comparar.`
                : diff === 0 ? `Lo mismo que en ${year - 1} ${span}.`
                : `${books(Math.abs(diff))} ${diff > 0 ? "más" : "menos"} que en ${year - 1} ${span} (${previous}).`}
            </p>
          </div>
          <label className="koa-label">Año
            <select className="koa-field mt-1" value={year} onChange={(e) => { setYear(Number(e.target.value)); setActive(null); }}>
              {readingYears(completed, thisYear).map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
        </div>
        <ul className="stats-legend" aria-label="Leyenda">
          <li><i className="now" />{year}</li>
          <li><i className="before" />{year - 1}</li>
        </ul>
        <div className="stats-plot" onMouseLeave={() => setActive(null)}>
          <div className="stats-grid" aria-hidden>
            {ticks.map((t) => <span key={t} style={{ bottom: `${(t / top) * 100}%` }}><em>{t}</em></span>)}
          </div>
          {MONTHS.map((m, i) => (
            <button key={m} type="button" className="stats-month" aria-label={`${m}: ${books(now[i])} en ${year}, ${books(before[i])} en ${year - 1}`}
              onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} onClick={() => setActive(i)}>
              <span className="stats-bars">
                <span className="before" style={{ height: `${(before[i] / top) * 100}%` }} />
                <span className="now" style={{ height: `${(now[i] / top) * 100}%` }} />
              </span>
              <span className="stats-label" aria-hidden><span>{m.slice(0, 3)}</span><span>{m[0]}</span></span>
              {active === i && (
                <span className={`stats-tip ${i > 8 ? "end" : i < 3 ? "start" : ""}`} role="presentation">
                  <b>{m}</b><span><i className="now" />{year}: {now[i]}</span><span><i className="before" />{year - 1}: {before[i]}</span>
                </span>
              )}
            </button>
          ))}
        </div>
        {best > 0 && <p className="koa-muted text-sm mt-3">Tu mejor mes de {year}: {now.flatMap((n, i) => (n === best ? [MONTHS[i].toLowerCase()] : [])).slice(0, 3).join(", ")} ({books(best)}).</p>}
        {undated > 0 && <p className="koa-muted text-xs mt-2">{undated === 1 ? "Hay 1 lectura" : `Hay ${undated} lecturas`} sin fecha de fin que no aparece{undated === 1 ? "" : "n"} aquí. Puedes añadirla en la ficha de cada libro.</p>}
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer koa-muted">Ver como tabla</summary>
          <table className="stats-table">
            <thead><tr><th scope="col">Mes</th><th scope="col">{year}</th><th scope="col">{year - 1}</th></tr></thead>
            <tbody>{MONTHS.map((m, i) => <tr key={m}><th scope="row">{m}</th><td>{now[i]}</td><td>{before[i]}</td></tr>)}</tbody>
          </table>
        </details>
      </section>

      <section className="dash-card">
        <h3 className="dash-card-title">Los géneros que más te llaman</h3>
        {shown.length ? (
          <>
            <p className="koa-muted text-sm mt-1">
              {yearGenres.total ? `En ${year}` : "En todas tus lecturas"}, lo que más leíste fue <strong className="text-foreground">{shown[0].genre}</strong> ({Math.round((100 * shown[0].count) / genres.total)} %).
              {loved && loved.stars! >= 3.5 && ` El que mejor valoras: ${loved.genre}, con ${loved.stars!.toLocaleString("es", { maximumFractionDigits: 1 })} estrellas de media.`}
            </p>
            <ul className="dash-dist">
              {[...shown, ...(rest ? [{ genre: "Otros", count: rest, stars: null }] : [])].map((r) => (
                <li key={r.genre}>
                  <span className="dash-dist-label">{r.genre}</span>
                  <span className="dash-dist-bar"><span className="lavender" style={{ width: `${(100 * r.count) / genres.total}%` }} /></span>
                  <span className="dash-dist-value">{r.count}</span>
                </li>
              ))}
            </ul>
            {genres.unknown > 0 && <p className="koa-muted text-xs mt-3">{genres.unknown === 1 ? "1 libro no tiene" : `${genres.unknown} libros no tienen`} género y no se cuenta{genres.unknown === 1 ? "" : "n"}.</p>}
          </>
        ) : <p className="koa-muted text-sm mt-2">Cuando termines libros con género, aquí verás hacia dónde te inclinas.</p>}
      </section>
    </div>
  );
}
