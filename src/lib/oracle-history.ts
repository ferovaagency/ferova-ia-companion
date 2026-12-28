import type { Book } from "@/types";
import { sameWork, type Work } from "./sagas";

export type Suggestion = { options: { title: string; author: string; aliases?: string[] }[]; created_at: string };
export type Outcome =
  | { kind: "followed" | "saved"; title: string }
  | { kind: "own"; title: string; author: string; genre: string }
  | { kind: "retried" | "undecided" };
type HistoryBook = Pick<Book, "title" | "author" | "genre" | "started_reading_at">;

const DAY = 86_400_000;
/** Qué hizo la persona después de cada consulta: siguió una sugerencia o empezó otro libro por su cuenta. */
export function suggestionOutcomes(suggestions: Suggestion[], books: HistoryBook[], wishes: (Work & { created_at: string })[]): { suggestion: Suggestion; outcome: Outcome }[] {
  const ordered = [...suggestions].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
  return ordered.map((suggestion, i) => {
    const from = Date.parse(suggestion.created_at);
    const next = ordered[i + 1] ? Date.parse(ordered[i + 1].created_at) : Infinity;
    const isOption = (b: Work) => suggestion.options.some((o) => sameWork(b, o));
    const started = books
      .filter((b) => b.started_reading_at && Date.parse(b.started_reading_at) >= from)
      .sort((a, b) => Date.parse(a.started_reading_at!) - Date.parse(b.started_reading_at!));
    // Seguir una sugerencia cuenta aunque pasen semanas; empezar otro libro solo si fue poco después.
    const followed = started.find((b) => isOption(b) && Date.parse(b.started_reading_at!) < from + 60 * DAY);
    if (followed) return { suggestion, outcome: { kind: "followed", title: followed.title } };
    const saved = wishes.find((w) => Date.parse(w.created_at) >= from && Date.parse(w.created_at) < from + 14 * DAY && isOption(w));
    if (saved) return { suggestion, outcome: { kind: "saved", title: saved.title } };
    const own = started.find((b) => Date.parse(b.started_reading_at!) < Math.min(next, from + 14 * DAY));
    if (own) return { suggestion, outcome: { kind: "own", title: own.title, author: own.author, genre: own.genre } };
    return { suggestion, outcome: { kind: next - from < 30 * 60_000 ? "retried" : "undecided" } };
  });
}

/** Historial breve para el Oráculo, del más reciente al más antiguo. */
export function historyPrompt(rows: ReturnType<typeof suggestionOutcomes>): string {
  const lines = rows.slice(-12).reverse().map(({ suggestion, outcome }) => {
    const offered = suggestion.options.map((o) => `${o.title} (${o.author})`).join("; ");
    const result = outcome.kind === "followed" ? `SIGUIÓ la sugerencia y empezó «${outcome.title}»`
      : outcome.kind === "saved" ? `guardó «${outcome.title}» en deseos`
      : outcome.kind === "own" ? `NO la siguió: empezó por su cuenta «${outcome.title}» de ${outcome.author} (${outcome.genre})`
      : outcome.kind === "retried" ? "pidió otras opciones enseguida" : "todavía no eligió ninguna";
    return `- Propuse ${offered} → ${result}`;
  });
  return lines.join("\n");
}
