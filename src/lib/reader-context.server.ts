import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { historyPrompt, suggestionOutcomes, type Suggestion } from "./oracle-history";
export async function readerContext(client: SupabaseClient<Database>, userId: string) {
  const books: Database["public"]["Tables"]["books"]["Row"][] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await client.from("books").select("*").eq("user_id", userId).order("id").range(from, from + 499);
    if (error) throw error;
    books.push(...data);
    if (data.length < 500) break;
  }
  const [feelings, notes, prefs] = await Promise.all([
    client.from("reader_feelings").select("*").eq("user_id", userId),
    client.from("reader_notes").select("book_id,page,chapter,feeling_tags").eq("user_id", userId).order("created_at", { ascending: false }).limit(100),
    client.from("reader_preferences").select("pace,moods").eq("user_id", userId).maybeSingle(),
  ]);
  for (const result of [feelings, notes, prefs]) if (result.error) throw result.error;
  return { books, feelings: feelings.data ?? [], pageFeelings: notes.data ?? [], preferences: prefs.data };
}

type Untyped = { from: (table: string) => any };
const KEEP = 40;
/**
 * Qué hizo la persona con las sugerencias anteriores. Es una ayuda para afinar: si la tabla
 * aún no existe o la consulta falla, el Oráculo responde igual, sin historial.
 */
export async function oracleHistory(client: SupabaseClient<Database>, userId: string, books: Database["public"]["Tables"]["books"]["Row"][]) {
  try {
    const [suggestions, wishes] = await Promise.all([
      (client as unknown as Untyped).from("reader_oracle_suggestions").select("options,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(KEEP),
      (client as unknown as Untyped).from("reader_wishes").select("title,author,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(200),
    ]);
    if (suggestions.error || wishes.error) return "";
    return historyPrompt(suggestionOutcomes(suggestions.data as Suggestion[], books, wishes.data));
  } catch { return ""; }
}
/** Guarda solo los títulos propuestos, nunca lo que la persona escribió. Conserva las últimas consultas. */
export async function rememberSuggestion(client: SupabaseClient<Database>, userId: string, options: Suggestion["options"]) {
  try {
    const table = () => (client as unknown as Untyped).from("reader_oracle_suggestions");
    const saved = await table().insert({ user_id: userId, options });
    if (saved.error) return;
    const old = await table().select("id").eq("user_id", userId).order("created_at", { ascending: false }).range(KEEP, KEEP + 50);
    if (old.data?.length) await table().delete().in("id", old.data.map((r: { id: string }) => r.id));
  } catch { /* El historial no debe impedir una recomendación. */ }
}
