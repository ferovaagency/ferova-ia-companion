import { describe, expect, it } from "vitest";
import { bookDescriptionTag, bookJsonLd, bookTitleTag, buyRedirectUrl, chunk, isBookIndexable, isEditorialIndexable, makeExcerpt, safeBuyUrl, sitemapIndexXml, urlsetXml, type PublicBook } from "@/lib/book-seo";

const base: PublicBook = { id: "1", slug: "libro-ana", title: "Libro", authors: ["Ana"], excerpt: "Una historia. Otra frase. Tercera.", own_description: "", cover_url: null, product_url: "https://tienda.example/libro", updated_at: "2026-12-01T00:00:00Z", editorial_slug: "ed", editorial_name: "Ed", review_count: 0, last_review_at: null };

describe("indexación", () => {
  it("exige 3 reseñas o 300 caracteres propios", () => {
    expect(isBookIndexable({ review_count: 2, own_description: "x".repeat(299) })).toBe(false);
    expect(isBookIndexable({ review_count: 3, own_description: "" })).toBe(true);
    expect(isBookIndexable({ review_count: 0, own_description: "x".repeat(300) })).toBe(true);
    expect(isEditorialIndexable("x".repeat(200), 2)).toBe(false);
    expect(isEditorialIndexable("x".repeat(199), 3)).toBe(false);
    expect(isEditorialIndexable("x".repeat(200), 3)).toBe(true);
  });
});
describe("títulos", () => {
  it("respeta 60 caracteres y no corta el autor", () => {
    expect(bookTitleTag("Libro", "Ana")).toBe("Libro de Ana — reseñas y dónde leerlo | Lee con Koa");
    const t = bookTitleTag("Cien años de soledad y otras muchas historias largas", "García Márquez");
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t).toContain("García Márquez");
  });
  it("usa solo el número real de reseñas", () => {
    expect(bookDescriptionTag("L", "A", 0)).toContain("reseñas de lectores");
    expect(bookDescriptionTag("L", "A", 4)).toContain("4 reseñas de lectores");
  });
});
describe("extracto", () => {
  it("máximo 2 frases y 300 caracteres", () => {
    expect(makeExcerpt("Una. Dos. Tres.")).toBe("Una. Dos…");
    const long = makeExcerpt("palabra ".repeat(100));
    expect(long.length).toBeLessThanOrEqual(301);
    expect(long.endsWith("…")).toBe(true);
    expect(makeExcerpt("")).toBe("");
  });
});
describe("JSON-LD", () => {
  const rev = (n: number) => Array.from({ length: n }, (_, i) => ({ id: String(i), stars: 4, review: "Bueno", tags: [] }));
  it("sin valoración con menos de 3 reseñas, y nunca precio", () => {
    const ld = bookJsonLd(base, rev(2));
    expect(ld.aggregateRating).toBeUndefined();
    expect(ld.review).toBeUndefined();
    expect(JSON.stringify(ld)).not.toContain("offers");
    expect(ld.description).toBe("Una historia. Otra frase…");
  });
  it("con 3 reseñas incluye valoración real", () => {
    const ld = bookJsonLd(base, rev(3)) as any;
    expect(ld.aggregateRating.reviewCount).toBe(3);
    expect(ld.aggregateRating.ratingValue).toBe("4.0");
    expect(ld.review).toHaveLength(3);
  });
});
describe("compra y sitemap", () => {
  it("solo https y agrega utm", () => {
    expect(safeBuyUrl("http://x.co")).toBeNull();
    expect(safeBuyUrl("javascript:alert(1)")).toBeNull();
    const u = new URL(buyRedirectUrl("https://t.co/p?a=1", "ed")!);
    expect(u.searchParams.get("utm_source")).toBe("leeconkoa");
    expect(u.searchParams.get("utm_campaign")).toBe("ed");
    expect(u.searchParams.get("a")).toBe("1");
  });
  it("sitemap escapa y omite lastmod inválido", () => {
    const x = urlsetXml([{ loc: "https://a.co/?a=1&b=2", lastmod: "no" }]);
    expect(x).toContain("&amp;");
    expect(x).not.toContain("lastmod");
    expect(sitemapIndexXml([{ loc: "https://a.co/s.xml", lastmod: "2026-12-01T00:00:00Z" }])).toContain("<lastmod>2026-12-01T00:00:00.000Z</lastmod>");
    expect(chunk([1, 2, 3], 2)).toEqual([[1, 2], [3]]);
  });
});
