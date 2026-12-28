import { z } from "zod";
import type { Book, RecommendationOption } from "@/types";
import { sameAuthor, sameWork, seriesKey, type Work } from "./sagas";
type ShelfBook = Pick<Book, "id" | "title" | "author" | "status"> &
  Partial<Pick<Book, "series_name" | "series_index">>;
function eligibleSeries(
  book: Pick<ShelfBook, "author" | "series_name" | "series_index">,
  shelf: ShelfBook[],
) {
  if (!book.series_name) return true;
  const series = seriesKey(book.series_name, book.author);
  if (shelf.some((b) => b.series_name && seriesKey(b.series_name, b.author) === series && b.status === "ABANDONED"))
    return false;
  if (book.series_index === 1) return true;
  if (!book.series_index) return false;
  return shelf.some(
    (b) =>
      b.status === "READ" &&
      b.series_name &&
      seriesKey(b.series_name, b.author) === series &&
      b.series_index === book.series_index! - 1,
  );
}
export function eligibleBooks(shelf: ShelfBook[]) {
  return shelf.filter(
    (b) => (b.status === "TBR" || b.status === "READING") && eligibleSeries(b, shelf),
  );
}
const option = z.object({
  reasoning: z.string().trim().min(1),
  bookId: z.string().nullish(),
  external: z
    .object({
      title: z.string().trim().min(1),
      author: z.string().trim().min(1),
      genre: z.string().optional(),
      pages: z.number().int().min(0).optional(),
      moods: z.array(z.string()).optional(),
      description: z.string().optional(),
      series_name: z.string().nullish(),
      series_index: z.number().positive().nullish(),
      original_title: z.string().trim().max(300).nullish(),
      other_titles: z.array(z.string().trim().max(300)).max(8).nullish(),
    })
    .nullish(),
});
const asWork = (b: { title: string; author: string; original_title?: string | null; other_titles?: string[] | null }): Work => ({
  title: b.title,
  author: b.author,
  aliases: [b.original_title, ...(b.other_titles ?? [])],
});
/** «Título · Autor», como lo envía la pantalla al pedir otras opciones. */
export function parseExcluded(exclude: string[] = []): Work[] {
  return exclude.flatMap((line) => {
    const cut = line.lastIndexOf(" · ");
    return cut > 0 ? [{ title: line.slice(0, cut), author: line.slice(cut + 3) }] : [];
  });
}
/**
 * Añade a `selected` las opciones válidas. Descarta lo que ya está en la estantería o ya se
 * propuso, también cuando es una traducción u otra edición. Devuelve lo descartado por repetido.
 */
export function collectOptions(raw: unknown, shelf: ShelfBook[], selected: RecommendationOption[], excluded: Work[] = []) {
  const repeated: string[] = [];
  if (!Array.isArray(raw)) return repeated;
  const available = eligibleBooks(shelf);
  const seen = [
    ...excluded,
    ...selected.map((o) => asWork(o.external ?? shelf.find((b) => b.id === o.bookId)!)),
  ];
  for (const candidate of raw) {
    if (selected.length >= 3) break;
    const parsed = option.safeParse(candidate);
    if (!parsed.success) continue;
    const { bookId, external, reasoning } = parsed.data;
    if (Boolean(bookId) === Boolean(external)) continue;
    const book = external ?? available.find((b) => b.id === bookId);
    if (!book) continue;
    const work = asWork(book);
    // Un pendiente cuya otra edición ya se leyó tampoco es una lectura nueva.
    const owned = shelf.some((b) => (external ? true : b.status === "READ") && sameWork(work, b));
    if (owned || seen.some((s) => sameWork(work, s))) {
      repeated.push(book.title);
      continue;
    }
    if (external && !eligibleSeries(external, shelf)) continue;
    selected.push({ bookId, external, reasoning });
    seen.push(work);
  }
  return repeated;
}

/** Libros del mismo autor que ya leyó: la revisión comprueba si alguno es la misma obra. */
export function readBySameAuthor(option: RecommendationOption, shelf: ShelfBook[]) {
  const book = option.external ?? shelf.find((b) => b.id === option.bookId);
  return book ? shelf.filter((b) => b.id !== option.bookId && (option.external || b.status === "READ") && sameAuthor(b.author, book.author)).map((b) => b.title) : [];
}

const review = z.object({ reject: z.array(z.object({ index: z.number().int().min(0).max(2), reason: z.string().max(300).default("") })) });
/** Quita las opciones que la revisión rechazó y devuelve los motivos para el siguiente intento. */
export function applyReview(raw: unknown, selected: RecommendationOption[], shelf: ShelfBook[]): { work: Work; reason: string }[] {
  const parsed = review.safeParse(raw);
  if (!parsed.success) return [];
  const drop = new Map(parsed.data.reject.filter((r) => r.index < selected.length).map((r) => [r.index, r.reason]));
  const rejected = selected.flatMap((o, i) => (drop.has(i) ? [{ work: asWork(o.external ?? shelf.find((b) => b.id === o.bookId)!), reason: drop.get(i)! }] : []));
  selected.splice(0, selected.length, ...selected.filter((_, i) => !drop.has(i)));
  return rejected;
}
