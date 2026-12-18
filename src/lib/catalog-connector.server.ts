import process from "node:process";
import { timingSafeEqual } from "node:crypto";
import { lookup } from "node:dns/promises";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { findEdition } from "./isbn-catalog";
import { isbn13 } from "./reading";
import {
  BOT_NAME,
  httpsUrl,
  isPrivateIp,
  mergeByIsbn,
  parseJsonLd,
  parseOnix,
  parseShopify,
  parseWooStore,
  robotsAllows,
  shortExcerpt,
  sitemapLocs,
  SOURCE_ORDER,
  type CatalogRecord,
  type SourceKind,
} from "./catalog-connector";

// Actualización diaria del catálogo por ISBN. Solo lee fuentes con permiso escrito registrado
// (catalog_sources.permission_*) y que robots.txt permita. Nunca lee ni guarda precios.
const MAX_BYTES = 8_000_000;
const MAX_PAGES = 150;
const PAGE_DELAY_MS = 1000;

interface SourceRow {
  id: string;
  editorial_id: string;
  kind: SourceKind;
  url: string | null;
  isbn_list: string[];
  permission_confirmed_at: string | null;
}
interface Db {
  from(table: string): {
    select(cols: string): {
      eq(
        c: string,
        v: unknown,
      ): Promise<{ data: unknown[] | null; error: { message: string } | null }>;
    };
    update(v: Record<string, unknown>): { eq(c: string, v: unknown): Promise<unknown> };
  };
  rpc(
    fn: string,
    args: Record<string, unknown>,
  ): Promise<{ data: unknown; error: { message: string } | null }>;
}
const db = () => supabaseAdmin as unknown as Db;

export function authorizedSync(request: Request): boolean {
  const secret = process.env.CATALOG_SYNC_SECRET;
  if (!secret) return false;
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

function safeHost(url: URL) {
  const h = url.hostname.toLowerCase();
  return (
    url.protocol === "https:" &&
    h.includes(".") &&
    !/^(localhost|.*\.local|.*\.internal)$/.test(h) &&
    !/^[\d.]+$/.test(h) &&
    !h.includes(":") &&
    !h.startsWith("[")
  );
}
/** Resuelve el nombre y exige que TODAS sus IP sean públicas (si no resuelve, no se lee). */
async function assertPublicHost(url: URL): Promise<void> {
  if (!safeHost(url)) throw new Error("Dirección no permitida");
  let addrs: { address: string }[];
  try {
    addrs = await lookup(url.hostname, { all: true });
  } catch {
    throw new Error("No se pudo resolver la dirección");
  }
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("Dirección no permitida");
}
const MAX_REDIRECTS = 5;
async function get(url: string, accept = "*/*"): Promise<string> {
  let target = new URL(url);
  for (let hop = 0; ; hop++) {
    // Cada salto (incluido el primero) se valida ANTES de pedirlo.
    await assertPublicHost(target);
    const response = await fetch(target, {
      headers: { "user-agent": `${BOT_NAME}/1.0 (+https://librero-ia.ferova.com.co)`, accept },
      signal: AbortSignal.timeout(20000),
      redirect: "manual",
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || hop >= MAX_REDIRECTS) throw new Error("Redirección no permitida");
      target = new URL(location, target);
      continue;
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const text = await response.text();
    if (text.length > MAX_BYTES) throw new Error("Respuesta demasiado grande");
    return text;
  }
}
const robotsCache = new Map<string, string>();
async function allowed(url: string): Promise<boolean> {
  const u = new URL(url);
  if (!robotsCache.has(u.origin)) {
    robotsCache.set(u.origin, await get(`${u.origin}/robots.txt`).catch(() => ""));
  }
  return robotsAllows(robotsCache.get(u.origin) ?? "", u.pathname + u.search);
}
async function readAllowed(url: string, accept?: string) {
  if (!(await allowed(url))) throw new Error("robots.txt no permite leer " + new URL(url).pathname);
  return get(url, accept);
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fromSource(src: SourceRow): Promise<CatalogRecord[]> {
  const url = src.url ?? "";
  switch (src.kind) {
    case "onix":
      return parseOnix(await readAllowed(url, "application/xml,text/xml"));
    case "woocommerce": {
      const out: CatalogRecord[] = [];
      for (let page = 1; page <= 20; page++) {
        const raw = JSON.parse(
          await readAllowed(
            `${url.replace(/\/$/, "")}/wp-json/wc/store/v1/products?per_page=100&page=${page}`,
          ),
        );
        const batch = parseWooStore(raw);
        out.push(...batch);
        if (!Array.isArray(raw) || raw.length < 100) break;
        await sleep(PAGE_DELAY_MS);
      }
      return out;
    }
    case "shopify": {
      const origin = new URL(url).origin;
      const out: CatalogRecord[] = [];
      for (let page = 1; page <= 20; page++) {
        const raw = JSON.parse(await readAllowed(`${origin}/products.json?limit=250&page=${page}`));
        const n = (raw as { products?: unknown[] }).products?.length ?? 0;
        out.push(...parseShopify(raw, origin));
        if (n < 250) break;
        await sleep(PAGE_DELAY_MS);
      }
      return out;
    }
    case "jsonld": {
      const locs = sitemapLocs(await readAllowed(url, "application/xml,text/xml")).slice(
        0,
        MAX_PAGES,
      );
      const out: CatalogRecord[] = [];
      for (const loc of locs) {
        if (!httpsUrl(loc) || new URL(loc).origin !== new URL(url).origin) continue;
        try {
          out.push(...parseJsonLd(await readAllowed(loc, "text/html"), loc));
        } catch {
          /* página aislada: se omite */
        }
        await sleep(PAGE_DELAY_MS);
      }
      return out;
    }
    case "isbn_list": {
      const out: CatalogRecord[] = [];
      for (const raw of src.isbn_list) {
        const isbn = isbn13(raw);
        if (!isbn) continue;
        const { edition } = await findEdition(isbn);
        if (!edition) continue;
        out.push({
          isbns: [isbn],
          title: edition.title,
          authors: edition.authors?.map((a) => a.name) ?? [],
          excerpt: "",
          cover: httpsUrl(edition.cover?.medium),
        });
      }
      return out;
    }
  }
}

export async function runCatalogSync() {
  const { data, error } = await db()
    .from("catalog_sources")
    .select("id, editorial_id, kind, url, isbn_list, permission_confirmed_at")
    .eq("enabled", true);
  if (error) throw new Error(error.message);
  const byEditorial = new Map<string, SourceRow[]>();
  for (const s of (data ?? []) as SourceRow[]) {
    if (!s.permission_confirmed_at) continue; // sin permiso escrito no se lee
    byEditorial.set(s.editorial_id, [...(byEditorial.get(s.editorial_id) ?? []), s]);
  }
  const summary: { editorial: string; books: number; skipped: number; errors: string[] }[] = [];
  for (const [editorial, sources] of byEditorial) {
    sources.sort((a, b) => SOURCE_ORDER.indexOf(a.kind) - SOURCE_ORDER.indexOf(b.kind));
    const errors: string[] = [];
    const records: CatalogRecord[] = [];
    for (const src of sources) {
      try {
        const found = await fromSource(src);
        records.push(...found);
        await db()
          .from("catalog_sources")
          .update({
            last_run_at: new Date().toISOString(),
            last_status: "ok",
            last_count: found.length,
          })
          .eq("id", src.id);
      } catch (e) {
        const message = e instanceof Error ? e.message : "error";
        errors.push(`${src.kind}: ${message}`);
        await db()
          .from("catalog_sources")
          .update({ last_run_at: new Date().toISOString(), last_status: message.slice(0, 200) })
          .eq("id", src.id);
      }
    }
    let books = 0,
      skipped = 0;
    for (const rec of mergeByIsbn(records)) {
      const { data: id, error: rpcError } = await db().rpc("upsert_catalog_book", {
        p_editorial: editorial,
        p_isbns: rec.isbns,
        p_title: rec.title,
        p_authors: rec.authors,
        p_excerpt: shortExcerpt(rec.excerpt),
        p_cover: rec.cover ?? "",
        p_url: rec.url ?? "",
      });
      if (rpcError) errors.push(rpcError.message);
      else if (id) books++;
      else skipped++;
    }
    summary.push({ editorial, books, skipped, errors });
  }
  return summary;
}
