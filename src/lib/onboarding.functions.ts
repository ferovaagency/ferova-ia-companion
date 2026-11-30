import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// Primera selección del onboarding: libros verificados en el catálogo según los géneros
// y temas elegidos. No usa IA ni consume cuota; descarta lo que ya está en la biblioteca
// o en deseos. Guardar uno usa saveBingoWish, que vuelve a verificarlo en el catálogo.
const SUBJECTS: Record<string, string> = {
  "Fantasía": "subject:fantasy",
  "Misterio": "subject:mystery",
  "Romance": "subject:romance",
  "Ciencia ficción": "subject:science fiction",
  "Historia": "subject:historical fiction",
  "Humor": "subject:humor",
  "Poesía": "subject:poetry",
  "Aprender algo nuevo": "subject:popular science",
};

export const onboardingPicks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        genres: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
        themes: z.array(z.string().trim().min(1).max(40)).max(12),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { catalogPool } = await import("./catalog-discoveries.server");
    const { uniqueDiscoveries } = await import("./reader-discoveries");
    const [books, wishes] = await Promise.all([
      context.supabase.from("books").select("title,author,isbn").eq("user_id", context.userId),
      context.supabase.from("reader_wishes").select("title,author,isbn").eq("user_id", context.userId),
    ]);
    if (books.error) throw books.error;
    if (wishes.error) throw wishes.error;
    const queries = [
      ...data.genres.slice(0, 4).map((g) => ({ label: g, q: SUBJECTS[g] ?? g })),
      ...data.themes.slice(0, 2).map((t) => ({ label: t, q: t })),
    ].slice(0, 6);
    type Book = Awaited<ReturnType<typeof catalogPool>>[number];
    const pools = await Promise.all(
      queries.map(async (query) => ({ label: query.label, pool: (await catalogPool([query.q])).filter((b) => b.cover_url) })),
    );
    const excluded = [...books.data, ...wishes.data];
    const picks: { label: string; book: Book }[] = [];
    // Una por consulta, en turnos, para que la selección refleje varios gustos.
    for (let round = 0; round < 4 && picks.length < 4; round++) {
      for (const { label, pool } of pools) {
        if (picks.length >= 4) break;
        const next = uniqueDiscoveries(pool, [...excluded, ...picks.map((p) => p.book)])[0];
        if (next) picks.push({ label, book: next });
      }
    }
    return { picks };
  });
