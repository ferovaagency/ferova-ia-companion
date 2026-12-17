import { isbn13 } from "./reading";

// Parsers puros del conector de catálogo por ISBN. Sin red: la red vive en catalog-connector.server.ts.
// Solo se conserva título, autores, extracto corto, portada y enlace. Nunca se lee ni se guarda el precio.

export type SourceKind = "onix" | "woocommerce" | "shopify" | "jsonld" | "isbn_list";
export interface CatalogRecord {
  isbns: string[];
  title: string;
  authors: string[];
  excerpt: string;
  cover?: string;
  url?: string;
}

export const SOURCE_ORDER: SourceKind[] = ["onix", "woocommerce", "shopify", "jsonld", "isbn_list"];
export const BOT_NAME = "KoaCatalogBot";
const EXCERPT_MAX = 280;

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};
export function stripText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  // ONIX suele traer el HTML escapado (&lt;p&gt;): se decodifica y se vuelve a limpiar.
  const once = stripOnce(raw);
  return /&lt;|&#60;/i.test(raw) ? stripOnce(once) : once;
}
function stripOnce(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<(br|\/p|\/div|\/li)\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff)))
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}
/** Extracto corto: texto plano, máx. 280 caracteres, cortado en palabra. */
export function shortExcerpt(raw: unknown): string {
  const text = stripText(raw);
  if (text.length <= EXCERPT_MAX) return text;
  const cut = text.slice(0, EXCERPT_MAX - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), 120)).replace(/[\s,;:.-]+$/, "") + "…";
}
export function httpsUrl(raw: unknown, base?: string): string | undefined {
  if (typeof raw !== "string" || !raw.trim()) return undefined;
  try {
    const url = new URL(raw.trim(), base);
    return url.protocol === "https:" && !/\s/.test(url.href) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
function validIsbns(...values: unknown[]): string[] {
  const out = new Set<string>();
  for (const value of values.flat()) {
    if (typeof value !== "string" && typeof value !== "number") continue;
    const isbn = isbn13(String(value));
    if (isbn) out.add(isbn);
  }
  return [...out];
}
const asArray = <T>(v: T | T[] | undefined | null): T[] =>
  v == null ? [] : Array.isArray(v) ? v : [v];

// ---------- ONIX 3 (etiquetas largas y cortas) ----------
const pick = (xml: string, names: string[]) => {
  const seen = new Set<number>();
  const out: string[] = [];
  for (const name of names) {
    const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "gi");
    for (const m of xml.matchAll(re)) {
      if (seen.has(m.index)) continue;
      seen.add(m.index);
      out.push(m[1]);
    }
  }
  return out;
};
const first = (xml: string, names: string[]) => pick(xml, names)[0] ?? "";

export function parseOnix(xml: string): CatalogRecord[] {
  const records: CatalogRecord[] = [];
  for (const product of pick(xml, ["Product", "product"])) {
    const isbns: string[] = [];
    for (const id of pick(product, ["ProductIdentifier", "productidentifier"])) {
      if (stripText(first(id, ["ProductIDType", "b221"])) === "15")
        isbns.push(stripText(first(id, ["IDValue", "b244"])));
    }
    const title = stripText(
      first(first(product, ["TitleDetail", "titledetail"]), ["TitleText", "b203"]),
    );
    const found = validIsbns(isbns);
    if (!found.length || !title) continue;
    const authors = pick(product, ["Contributor", "contributor"])
      .filter((c) => {
        const role = stripText(first(c, ["ContributorRole", "b035"]));
        return !role || role.startsWith("A");
      })
      .map((c) => stripText(first(c, ["PersonName", "b036", "CorporateName", "b047"])))
      .filter(Boolean);
    const texts = pick(product, ["TextContent", "textcontent"]);
    const wanted = (type: string) =>
      texts.find((t) => stripText(first(t, ["TextType", "x426"])) === type);
    const textNode = wanted("02") ?? wanted("03") ?? wanted("01") ?? texts[0] ?? "";
    const cover = pick(product, ["SupportingResource", "supportingresource"])
      .filter((r) => stripText(first(r, ["ResourceContentType", "x436"])) === "01")
      .map((r) => httpsUrl(stripText(first(r, ["ResourceLink", "x435"]))))
      .find(Boolean);
    records.push({
      isbns: found,
      title,
      authors,
      excerpt: shortExcerpt(first(textNode, ["Text", "d104"])),
      cover,
      url: httpsUrl(
        stripText(
          first(first(product, ["ProductWebsite", "productwebsite"]), ["WebsiteLink", "b295"]),
        ),
      ),
    });
  }
  return records;
}

// ---------- WooCommerce Store API (/wp-json/wc/store/v1/products) ----------
interface WooProduct {
  name?: string;
  sku?: string;
  permalink?: string;
  short_description?: string;
  description?: string;
  images?: { src?: string }[];
  attributes?: { name?: string; terms?: { name?: string }[] }[];
}
export function parseWooStore(data: unknown): CatalogRecord[] {
  const out: CatalogRecord[] = [];
  for (const p of asArray(data as WooProduct[])) {
    if (!p || typeof p !== "object") continue;
    const attrs = p.attributes ?? [];
    const isbnAttr = attrs.find((a) => /isbn/i.test(a.name ?? ""))?.terms?.map((t) => t.name);
    const isbns = validIsbns(p.sku, isbnAttr);
    const title = stripText(p.name);
    if (!isbns.length || !title) continue;
    const authors = (attrs.find((a) => /^(autor|autores|author)/i.test(a.name ?? ""))?.terms ?? [])
      .map((t) => stripText(t.name))
      .filter(Boolean);
    out.push({
      isbns,
      title,
      authors,
      excerpt: shortExcerpt(p.short_description || p.description),
      cover: httpsUrl(p.images?.[0]?.src),
      url: httpsUrl(p.permalink),
    });
  }
  return out;
}

// ---------- Shopify (/products.json) ----------
interface ShopifyProduct {
  title?: string;
  handle?: string;
  vendor?: string;
  body_html?: string;
  images?: { src?: string }[];
  variants?: { barcode?: string | null; sku?: string | null }[];
}
export function parseShopify(data: unknown, origin: string): CatalogRecord[] {
  const out: CatalogRecord[] = [];
  const products = (data as { products?: ShopifyProduct[] } | null)?.products;
  for (const p of asArray(products)) {
    const isbns = validIsbns((p.variants ?? []).flatMap((v) => [v.barcode, v.sku]));
    const title = stripText(p.title);
    if (!isbns.length || !title) continue;
    out.push({
      isbns,
      title,
      authors: [],
      excerpt: shortExcerpt(p.body_html),
      cover: httpsUrl(p.images?.[0]?.src),
      url: p.handle ? httpsUrl(`/products/${p.handle}`, origin) : undefined,
    });
  }
  return out;
}

// ---------- JSON-LD Book/Product ----------
export function parseJsonLd(html: string, pageUrl: string): CatalogRecord[] {
  const out: CatalogRecord[] = [];
  const nodes: Record<string, unknown>[] = [];
  const walk = (value: unknown) => {
    if (Array.isArray(value)) return value.forEach(walk);
    if (!value || typeof value !== "object") return;
    const node = value as Record<string, unknown>;
    nodes.push(node);
    walk(node["@graph"]);
  };
  for (const m of html.matchAll(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      walk(JSON.parse(m[1]));
    } catch {
      /* bloque inválido: se ignora */
    }
  }
  for (const n of nodes) {
    const types = asArray(n["@type"] as string | string[]);
    if (!types.some((t) => t === "Book" || t === "Product")) continue;
    const isbns = validIsbns(
      n.isbn as string,
      n.gtin13 as string,
      n.gtin as string,
      n.sku as string,
      asArray(n.workExample as Record<string, unknown>[]).map((w) => w?.isbn as string),
    );
    const title = stripText(n.name);
    if (!isbns.length || !title) continue;
    const authors = asArray(n.author as unknown)
      .map((a) => stripText(typeof a === "string" ? a : (a as { name?: string })?.name))
      .filter(Boolean);
    const image = asArray(n.image as unknown)[0];
    out.push({
      isbns,
      title,
      authors,
      excerpt: shortExcerpt(n.description),
      cover: httpsUrl(
        typeof image === "string" ? image : (image as { url?: string })?.url,
        pageUrl,
      ),
      url: httpsUrl(n.url, pageUrl) ?? httpsUrl(pageUrl),
    });
  }
  return out;
}
export function sitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([\s\S]*?)\s*<\/loc>/gi)]
    .map((m) => stripText(m[1]))
    .filter(Boolean);
}

// ---------- robots.txt ----------
/** true si el robots.txt permite leer `path` al bot; sin robots.txt válido se interpreta como permitido. */
export function robotsAllows(robots: string, path: string, bot = BOT_NAME): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; pattern: string }[] }[] = [];
  let current: (typeof groups)[number] | null = null;
  let lastWasAgent = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(m[2].toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && current) {
      lastWasAgent = false;
      if (m[2]) current.rules.push({ allow: key === "allow", pattern: m[2] });
    } else lastWasAgent = false;
  }
  const mine = groups.filter((g) =>
    g.agents.some((a) => a !== "*" && bot.toLowerCase().includes(a)),
  );
  const applicable = mine.length ? mine : groups.filter((g) => g.agents.includes("*"));
  let best: { allow: boolean; len: number } | null = null;
  for (const rule of applicable.flatMap((g) => g.rules)) {
    const re = new RegExp(
      "^" +
        rule.pattern
          .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
          .replace(/\*/g, ".*")
          .replace(/\\\$$/, "$"),
    );
    if (!re.test(path)) continue;
    const len = rule.pattern.length;
    if (!best || len > best.len || (len === best.len && rule.allow))
      best = { allow: rule.allow, len };
  }
  return best ? best.allow : true;
}

// ---------- unión por ISBN ----------
/** Une registros que comparten algún ISBN (ediciones con varios ISBN = un solo libro). Gana el primero que llega
 *  (las fuentes se pasan en orden de prioridad) y solo se rellenan los campos que le falten. */
export function mergeByIsbn(records: CatalogRecord[]): CatalogRecord[] {
  const merged: CatalogRecord[] = [];
  const owner = new Map<string, CatalogRecord>();
  for (const rec of records) {
    const matches = [
      ...new Set(rec.isbns.map((i) => owner.get(i)).filter((r): r is CatalogRecord => !!r)),
    ];
    if (!matches.length) {
      const copy = { ...rec, isbns: [...new Set(rec.isbns)] };
      merged.push(copy);
      copy.isbns.forEach((i) => owner.set(i, copy));
      continue;
    }
    const base = matches[0];
    for (const other of matches.slice(1)) {
      absorb(base, other);
      merged.splice(merged.indexOf(other), 1);
    }
    absorb(base, rec);
    base.isbns.forEach((i) => owner.set(i, base));
  }
  return merged;
}
function absorb(base: CatalogRecord, extra: CatalogRecord) {
  base.isbns = [...new Set([...base.isbns, ...extra.isbns])];
  if (!base.authors.length) base.authors = extra.authors;
  if (!base.excerpt) base.excerpt = extra.excerpt;
  base.cover ??= extra.cover;
  base.url ??= extra.url;
}

/** True si la IP (v4 o v6) es privada, local, de enlace local, de metadatos o reservada: nunca se lee. */
export function isPrivateIp(ip: string): boolean {
  const raw = ip.trim().toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
  const mapped = raw.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  const v4 = mapped ? mapped[1] : raw;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(v4)) {
    const [a, b] = v4.split(".").map(Number);
    if ([a, b].some((n) => n > 255)) return true;
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (raw.includes(":")) {
    return (
      raw === "::" || raw === "::1" ||
      /^f[cd]/.test(raw) || /^fe[89ab]/.test(raw) || /^ff/.test(raw) ||
      raw.startsWith("64:ff9b:") || raw.startsWith("2001:db8")
    );
  }
  return true;
}
