// Copia de src/lib/reading-stats.ts. No editar aquí: cambia el original y ejecuta «npm run compartido».
import type { Book } from "./types";
import type { Completion } from "./completion";
import { finishedDays } from "./reading-goal";
import { key } from "./sagas";

export const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

export function monthlyCounts(completed: Pick<Completion, "finished_at">[], year: number): number[] {
  const months = Array<number>(12).fill(0);
  for (const day of finishedDays(completed)) if (day.startsWith(`${year}-`)) months[Number(day.slice(5, 7)) - 1]++;
  return months;
}

/** Compara el mismo tramo del calendario: en marzo no se compara contra todo el año anterior. */
export function yearComparison(completed: Pick<Completion, "finished_at">[], year: number, today: string) {
  const days = finishedDays(completed);
  const cut = today.startsWith(`${year}-`) ? today.slice(5) : "12-31";
  const upTo = (y: number) => days.filter((d) => d.startsWith(`${y}-`) && d.slice(5) <= cut).length;
  return { current: upTo(year), previous: upTo(year - 1), partial: cut !== "12-31" };
}

export const readingYears = (completed: Pick<Completion, "finished_at">[], current: number) =>
  [...new Set([current, ...finishedDays(completed).map((d) => Number(d.slice(0, 4)))])].filter((y) => y <= current).sort((a, b) => b - a);

// El género llega como texto libre (catálogos en inglés, IA o la propia persona): se agrupa en familias.
const FAMILIES: [string, RegExp][] = [
  ["Romantasy", /romantasy|romance fantas|fantasia romant|romantic fantasy/],
  ["Ciencia ficción", /ciencia ficcion|science fiction|sci fi|distop|dystop|space opera|ciberpunk|cyberpunk/],
  ["Fantasía", /fantas|magia|realismo magico/],
  ["Terror", /terror|horror|gotic|gothic/],
  ["Misterio y suspenso", /misterio|myster|thriller|suspens|negra|polici|crimen|crime|detective|noir|intriga|espion/],
  ["Romance", /roman[ct]|amor|love/],
  ["Historia", /histori/],
  ["Biografía y memorias", /biogra|memoir|memorias/],
  ["Desarrollo personal", /autoayuda|self help|desarrollo personal|superacion|bienestar|productividad/],
  ["Poesía", /poes|poetry|poema/],
  ["Cómic y manga", /comic|manga|novela grafica|graphic novel/],
  ["Ensayo y divulgación", /ensayo|essay|divulgacion|no ficcion|nonfiction|non fiction|filosof|philosoph|psicolog|psycholog|ciencia|science|politic|economi|business|negocio|socio/],
  ["Juvenil e infantil", /juvenil|young adult|infantil|children|juvenile/],
  ["Clásicos", /clasic|classic/],
  ["Narrativa", /narrativ|contempor|literari|literary|ficcion|fiction|novela|drama|literatura/],
];
/** Familia del género, o null si el texto no dice nada («General»). */
export function genreFamily(genre: string): string | null {
  const g = key(genre);
  if (!g || g === "general") return null;
  if (g === "literatura") return "Narrativa";
  return FAMILIES.find(([, re]) => re.test(g))?.[0] ?? genre.trim();
}

export type GenreRow = { genre: string; count: number; stars: number | null };
/** Géneros de los libros leídos (todos o los de un año), del más leído al menos leído. */
export function genreLeanings(books: Pick<Book, "id" | "genre" | "user_rating" | "status">[], completed: Pick<Completion, "book_id" | "finished_at">[], year: number | null) {
  const ids = year === null ? null : new Set(completed.filter((c) => finishedDays([c])[0]?.startsWith(`${year}-`)).map((c) => c.book_id));
  const groups = new Map<string, { count: number; stars: number[] }>();
  let unknown = 0;
  for (const b of books) {
    if (ids ? !ids.has(b.id) : b.status !== "READ") continue;
    const genre = genreFamily(b.genre);
    if (!genre) { unknown++; continue; }
    const g = groups.get(genre) ?? { count: 0, stars: [] };
    g.count++;
    if (b.user_rating) g.stars.push(Number(b.user_rating));
    groups.set(genre, g);
  }
  const rows: GenreRow[] = [...groups].map(([genre, g]) => ({ genre, count: g.count, stars: g.stars.length > 1 ? g.stars.reduce((a, b) => a + b, 0) / g.stars.length : null }))
    .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre, "es"));
  return { rows, unknown, total: rows.reduce((n, r) => n + r.count, 0) };
}
