import process from "node:process";
import { z } from "zod";
import { generateResponse } from "@lovable.dev/ai-gateway";
import { uniqueDiscoveries, type IdentityBook, type CatalogBook } from "./reader-discoveries";

// Cada registro se valida por separado: un libro con formato raro no tira el resto.
const volumeItem = z.object({ id: z.string(), volumeInfo: z.object({ title: z.string(), authors: z.array(z.string()).optional(), description: z.string().optional(), pageCount: z.number().optional(), categories: z.array(z.string()).optional(), industryIdentifiers: z.array(z.object({ type: z.string(), identifier: z.string() })).optional(), imageLinks: z.object({ thumbnail: z.string().optional() }).optional() }) });
const openDoc = z.object({ key: z.string(), title: z.string(), author_name: z.array(z.string()).optional(), isbn: z.array(z.string()).optional(), cover_i: z.number().optional() });
const records = (value: unknown, field: string) => (value && typeof value === "object" && Array.isArray((value as Record<string, unknown>)[field]) ? ((value as Record<string, unknown>)[field] as unknown[]) : []);
// Open Library pide que los clientes se identifiquen; sin esto puede limitar o bloquear.
const CATALOG_HEADERS = { "user-agent": "LeeConKoa/1.0 (+https://librero-ia.ferova.com.co)", accept: "application/json" };
async function googleBooks(query: string, key: string): Promise<CatalogBook[]> {
  const response = await fetch(`https://www.googleapis.com/books/v1/volumes?${new URLSearchParams({ q: query, maxResults: "30", printType: "books", key })}`, { headers: CATALOG_HEADERS, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`google ${response.status}`);
  const items = records(await response.json(), "items").flatMap((raw) => { const r = volumeItem.safeParse(raw); return r.success ? [r.data] : []; });
  const books: CatalogBook[] = [];
  for (const item of items) {
    const info = item.volumeInfo;
    if (!info.authors?.length) continue;
    const url = info.imageLinks?.thumbnail?.replace(/^http:/, "https:");
    books.push({ catalog_id: `google:${item.id}`, title: info.title, author: info.authors.join(", "), isbn: info.industryIdentifiers?.find((i) => i.type === "ISBN_13")?.identifier ?? info.industryIdentifiers?.find((i) => i.type === "ISBN_10")?.identifier ?? null, cover_url: url && new URL(url).hostname === "books.google.com" ? url : null, pages: info.pageCount ?? 0, genre: info.categories?.[0] ?? "", description: (info.description ?? "").replace(/<[^>]+>/g, "").slice(0, 1200) });
  }
  return books;
}
async function openLibrary(query: string, timeout: number): Promise<CatalogBook[]> {
  const response = await fetch(`https://openlibrary.org/search.json?${new URLSearchParams({ q: query.replace(/(?:inauthor|subject|intitle):/g, "").replace(/["']/g, " ").trim(), limit: "30", fields: "key,title,author_name,isbn,cover_i" })}`, { headers: CATALOG_HEADERS, signal: AbortSignal.timeout(timeout) });
  if (!response.ok) throw new Error(`openlibrary ${response.status}`);
  const docs = records(await response.json(), "docs").flatMap((raw) => { const r = openDoc.safeParse(raw); return r.success ? [r.data] : []; });
  return docs.flatMap((doc) => (doc.author_name?.length ? [{ catalog_id: `openlibrary:${doc.key}`, title: doc.title, author: doc.author_name.join(", "), isbn: doc.isbn?.find((i) => i.length === 13) ?? doc.isbn?.[0] ?? null, cover_url: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : null, description: "" }] : []));
}
async function searchOne(query: string, key: string | undefined, timeout: number): Promise<CatalogBook[]> {
  const found: CatalogBook[] = [];
  // Sin API key, Google Books comparte un cupo global casi siempre agotado (429): no se consulta.
  if (key) {
    try { found.push(...(await googleBooks(query, key))); } catch (error) { console.warn("[catalog] Google Books", error instanceof Error ? error.message : error); }
  }
  try { found.push(...(await openLibrary(query, timeout))); } catch (error) { console.warn("[catalog] Open Library", error instanceof Error ? error.message : error); }
  return found;
}
// Cloudflare deja ~6 conexiones abiertas por petición: se busca de a 3 consultas para que
// ninguna espere en cola mientras corre su tiempo límite. Si nada responde, se reintenta con
// búsquedas más simples, una por una.
export async function catalogPool(queries: string[]): Promise<CatalogBook[]> {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  const list = queries.slice(0, 6);
  const books: CatalogBook[] = [];
  for (let i = 0; i < list.length; i += 3) {
    const batch = await Promise.all(list.slice(i, i + 3).map((q) => searchOne(q, key, 25000)));
    books.push(...batch.flat());
  }
  if (!books.length) {
    const simple = [...new Set(list.map((q) => q.replace(/(?:inauthor|subject|intitle):/g, "").split(/\s+/).filter((w) => w.length > 2).slice(0, 3).join(" ")).filter(Boolean))].slice(0, 3);
    for (const q of simple) {
      books.push(...(await searchOne(q, undefined, 25000)));
      if (books.length >= 40) break;
    }
    if (!books.length) console.warn("[catalog] sin resultados", list);
  }
  return uniqueDiscoveries(books, []);
}
const AI_MODEL = "openai/gpt-6-astra";
const outputText = (reply: Awaited<ReturnType<typeof generateResponse>>) =>
  reply.output.flatMap((item) => (item.type === "message" ? item.content.flatMap((part) => (part.type === "output_text" ? [part.text] : [])) : [])).join("");
const parseJson = (text: string) => JSON.parse(text.replace(/^```json\s*|```$/g, ""));
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Comprueba que un libro concreto (título y autor) exista en Open Library y devuelve su
 * registro real. Es una búsqueda exacta y rápida: mucho más precisa que buscar por temas.
 */
export async function verifyBook(idea: { title: string; author: string }): Promise<CatalogBook | null> {
  const response = await fetch(`https://openlibrary.org/search.json?${new URLSearchParams({ title: idea.title, author: idea.author, limit: "10", lang: "es", fields: "key,title,author_name,isbn,cover_i" })}`, { headers: CATALOG_HEADERS, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`openlibrary ${response.status}`);
  const docs = records(await response.json(), "docs").flatMap((raw) => { const r = openDoc.safeParse(raw); return r.success ? [r.data] : []; });
  const want = norm(idea.title);
  const surname = norm(idea.author).split(" ").pop() ?? "";
  // Título exacto primero; si no, uno muy parecido (que lo contenga y tenga casi el mismo largo).
  // Un tomo posterior («… II», «… 2», «… tomo 3») no es el libro que se pidió.
  const volume = (title: string) => title !== want && title.startsWith(want) && /^(?:\d+|[ivx]+|(?:vol|volumen|tomo|libro|parte)\s*\S+)$/.test(title.slice(want.length).trim());
  const score = (title: string) => (title === want ? 2 : volume(title) ? 0 : (title.includes(want) || want.includes(title)) && Math.min(title.length, want.length) / Math.max(title.length, want.length) >= 0.8 ? 1 : 0);
  const matches = docs
    .map((d) => ({ d, s: score(norm(d.title)) }))
    .filter(({ d, s }) => s > 0 && (d.author_name ?? []).some((a) => norm(a).includes(surname)))
    .sort((x, y) => y.s - x.s || Number(Boolean(y.d.cover_i)) - Number(Boolean(x.d.cover_i)))
    .map(({ d }) => d);
  const doc = matches[0];
  if (!doc?.author_name?.length) return null;
  return { catalog_id: `openlibrary:${doc.key}`, title: doc.title, author: doc.author_name.join(", "), isbn: doc.isbn?.find((i) => i.length === 13) ?? doc.isbn?.[0] ?? null, cover_url: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : null, description: "" };
}

export async function selectDiscoveries(context: unknown, request: string, count: number, excluded: IdentityBook[]) {
  // The oracle chooses identities FROM catalog records, never fabricates catalog metadata:
  // the AI proposes concrete books and each one only counts once Open Library confirms it.
  const ask = Math.min(40, count * 2 + 4);
  const owned = excluded.slice(0, 150).map((b) => `${b.title} — ${b.author}`);
  const verified: CatalogBook[] = [];
  try {
    const ideasReply = await generateResponse({ model: AI_MODEL, input: `Propón ${ask} libros reales y publicados, con título y autor exactos (de preferencia con edición en español), para esta persona: ${JSON.stringify(context)}. Contexto: ${request}. Varía autores y géneros; elige primeras entregas o libros independientes, nunca continuaciones de sagas. No incluyas ninguno de estos, que ya tiene o desea: ${JSON.stringify(owned)}. Sin diagnósticos. Devuelve SOLO JSON {"books":[{"title":string,"author":string}]}.` });
    const ideas = z.object({ books: z.array(z.object({ title: z.string().min(1).max(200), author: z.string().min(1).max(200) })).min(1).max(40) }).parse(parseJson(outputText(ideasReply))).books;
    // De a 5 verificaciones: por debajo del límite de conexiones de Cloudflare.
    for (let i = 0; i < ideas.length && verified.length < count; i += 5) {
      const batch = await Promise.all(ideas.slice(i, i + 5).map((idea) => verifyBook(idea).catch((error) => { console.warn("[catalog] verificar", error instanceof Error ? error.message : error); return null; })));
      for (const book of batch) if (book && verified.length < count && uniqueDiscoveries([book], [...excluded, ...verified]).length) verified.push(book);
    }
  } catch (error) {
    console.warn("[catalog] propuestas del Oráculo", error instanceof Error ? error.message : error);
  }
  if (verified.length >= count) return verified.slice(0, count);

  // Respaldo: búsqueda por temas para completar lo que falte.
  const missing = count - verified.length;
  const queryReply = await generateResponse({ model: AI_MODEL, input: `Devuelve SOLO JSON {"queries":[string]} con 6 búsquedas breves de catálogos de libros según estos gustos: ${JSON.stringify(context)}. Contexto actual: ${request}. Mezcla autores/géneros relevantes. Sin diagnósticos. No necesitas inventar libros.` });
  const queries = z.object({ queries: z.array(z.string().min(1).max(120)).min(1).max(6) }).parse(parseJson(outputText(queryReply)));
  const pool = uniqueDiscoveries(await catalogPool(queries.queries), [...excluded, ...verified]);
  if (pool.length + verified.length === 0) throw new Error("Los catálogos de libros no respondieron ahora. Conservamos tus ventanas abiertas; reintenta en unos minutos.");
  if (pool.length < missing) {
    const found = pool.length + verified.length;
    throw new Error(`Solo encontré ${found} ${found === 1 ? "libro verificable" : "libros verificables"} que no tienes, de ${count}. Conservamos tus ventanas abiertas; reintenta o cambia tus preferencias.`);
  }
  const selection = await generateResponse({ model: AI_MODEL, input: `Elige exactamente ${missing} libros distintos para la persona: ${JSON.stringify(context)}. Contexto: ${request}. No continuar sagas sin antecedente; elige primeras entregas o independientes. Devuelve SOLO JSON {"ids":[string]} usando EXCLUSIVAMENTE catalog_id de este catálogo verificado: ${JSON.stringify(pool.map((b) => ({ id: b.catalog_id, title: b.title, author: b.author })))}. No inventes IDs.` });
  const ids = z.object({ ids: z.array(z.string()).length(missing) }).parse(parseJson(outputText(selection))).ids;
  const chosen = uniqueDiscoveries(ids.flatMap((id) => { const b = pool.find((book) => book.catalog_id === id); return b ? [b] : []; }), [...excluded, ...verified]);
  const result = [...verified, ...chosen];
  if (result.length !== count) throw new Error("El Oráculo no reunió suficientes opciones distintas verificadas. No se guardaron resultados incompletos.");
  return result;
}
