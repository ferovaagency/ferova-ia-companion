import { supabase } from "@/integrations/supabase/client";
import type { PublicBook, PublicReview } from "@/lib/book-seo";

// Lecturas públicas del catálogo (anon). Solo libros con show=true de editoriales verificadas; sin precios.
type Rpc = (fn: string, args: object) => Promise<{ data: unknown; error: Error | null }>;
const rpc: Rpc = (fn, args) => (supabase as unknown as { rpc: Rpc }).rpc(fn, args);

/** RPC o tabla que aún no existe en la base (migraciones sin aplicar): se trata como "sin datos", nunca como 500. */
export function isMissingRelation(error: unknown): boolean {
  const e = error as { code?: string } | null;
  return !!e && ["PGRST202", "PGRST205", "42883", "42P01"].includes(e.code ?? "");
}

export interface PublicEditorial { slug: string; name: string; description: string; logo_url: string | null; store_url: string | null }

export async function fetchCatalogIndex(editorialSlug?: string, bookSlug?: string): Promise<PublicBook[]> {
  const { data, error } = await rpc("catalog_public_index", { p_editorial_slug: editorialSlug ?? null, p_book_slug: bookSlug ?? null });
  if (error) { if (isMissingRelation(error)) return []; throw error; }
  return Array.isArray(data) ? (data as PublicBook[]) : [];
}
export async function fetchEditorial(slug: string): Promise<PublicEditorial | null> {
  const client = supabase as unknown as { from: (t: string) => any };
  const { data, error } = await client.from("editorial_profiles").select("slug,name,description,logo_url,store_url").eq("slug", slug.toLowerCase()).maybeSingle();
  if (error) { if (isMissingRelation(error)) return null; throw error; }
  return (data as PublicEditorial | null) ?? null;
}
export async function fetchEditorials(): Promise<PublicEditorial[]> {
  const client = supabase as unknown as { from: (t: string) => any };
  const { data, error } = await client.from("editorial_profiles").select("slug,name,description,logo_url,store_url").order("name");
  if (error) { if (isMissingRelation(error)) return []; throw error; }
  return (data ?? []) as PublicEditorial[];
}
export async function fetchBookReviews(title: string, author: string): Promise<PublicReview[]> {
  const { data, error } = await rpc("reader_public_reviews", { p_title: title, p_author: author });
  if (error) { if (isMissingRelation(error)) return []; throw error; }
  return Array.isArray(data) ? (data as PublicReview[]) : [];
}
