import { describe, expect, it } from "vitest";
import {
  attributionMetadata,
  cleanTag,
  parseAttribution,
  shouldTagNewUser,
  sourceLabel,
} from "../src/lib/attribution";

describe("Atribución de registros", () => {
  it("limpia etiquetas de ref/utm", () => {
    expect(cleanTag("  Club Lectura Bogotá ")).toBe("club-lectura-bogota");
    expect(cleanTag("<script>")).toBe("script");
    expect(cleanTag("")).toBeUndefined();
    expect(cleanTag("x".repeat(100))).toHaveLength(60);
  });
  it("lee ?ref= y utm_*, y nada si no vienen", () => {
    const a = parseAttribution(
      "?ref=Aliado_1&utm_source=Instagram&utm_campaign=reto-dic",
      "/pro",
      new Date("2026-12-02T10:00:00Z"),
    );
    expect(a).toEqual({
      ref: "aliado_1",
      utm_source: "instagram",
      utm_campaign: "reto-dic",
      landing: "/pro",
      at: "2026-12-02T10:00:00.000Z",
    });
    expect(parseAttribution("?foo=1", "/")).toBeNull();
  });
  it("pasa a user_metadata y a etiqueta del admin", () => {
    const meta = attributionMetadata(
      parseAttribution("?utm_source=newsletter&utm_campaign=dic", "/"),
    );
    expect(meta.koa_utm_source).toBe("newsletter");
    expect(sourceLabel(meta)).toBe("newsletter / dic");
    expect(sourceLabel({ koa_ref: "club", koa_utm_source: "x" })).toBe("club");
    expect(sourceLabel({ name: "Ana" })).toBeNull();
    expect(attributionMetadata(null)).toEqual({});
  });
  it("solo etiqueta cuentas nuevas sin fuente", () => {
    const now = Date.parse("2026-12-02T10:00:00Z");
    expect(shouldTagNewUser({}, "2026-12-02T09:30:00Z", now)).toBe(true);
    expect(shouldTagNewUser({}, "2026-11-30T09:30:00Z", now)).toBe(false);
    expect(shouldTagNewUser({ koa_ref: "club" }, "2026-12-02T09:59:00Z", now)).toBe(false);
  });
});
