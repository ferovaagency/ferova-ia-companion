import { describe, it, expect, vi } from "vitest";

const state = vi.hoisted(() => ({ error: { code: "PGRST202", message: "missing" } as { code: string; message: string } | null }));
vi.mock("@/integrations/supabase/client", () => {
  const chain: Record<string, unknown> = {};
  const result = () => ({ data: null, error: state.error });
  chain.select = () => chain; chain.eq = () => chain; chain.order = () => Promise.resolve(result()); chain.maybeSingle = () => Promise.resolve(result());
  return { supabase: { rpc: () => Promise.resolve(result()), from: () => chain } };
});
import { fetchBookReviews, fetchCatalogIndex, fetchEditorial, fetchEditorials } from "../src/lib/public-catalog";

describe("public catalog without migrations 0021-0025", () => {
  it("returns empty or null (never throws) when the RPC or table is missing", async () => {
    expect(await fetchCatalogIndex(undefined, "x")).toEqual([]);
    expect(await fetchEditorial("x")).toBeNull();
    expect(await fetchEditorials()).toEqual([]);
    expect(await fetchBookReviews("t", "a")).toEqual([]);
  });
  it("still throws on other database errors", async () => {
    state.error = { code: "XX000", message: "boom" };
    await expect(fetchCatalogIndex()).rejects.toBeTruthy();
  });
});
