import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PRIVACY_VERSION } from "../src/lib/legal";
import { mobileAuthPage } from "../src/lib/mobile-auth.server";
import { faltaPolitica, mensaje, proximosAvisos } from "../app-movil/src/lib/textos";

const APP = fileURLToPath(new URL("../app-movil/", import.meta.url));
const files = (["app", "src"] as const).flatMap((d) => (readdirSync(APP + d, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${APP}${d}/${f}`));
const code = files.map((f) => [f.slice(APP.length), readFileSync(f, "utf8")] as const);
const all = code.map(([, t]) => t).join("\n");
const types = readFileSync(fileURLToPath(new URL("../src/integrations/supabase/types.ts", import.meta.url)), "utf8");
const migrations = ["../drizzle/migrations/", "../supabase/migrations/"].flatMap((d) => { const p = fileURLToPath(new URL(d, import.meta.url)); return readdirSync(p).filter((f) => f.endsWith(".sql")).map((f) => readFileSync(p + f, "utf8")); }).join("\n");

describe("app móvil: contrato con la web", () => {
  it("las reglas compartidas son iguales a las de la web", () => {
    expect(() => execFileSync("node", [`${APP}scripts/compartido.mjs`, "--revisar"], { stdio: "pipe" })).not.toThrow();
  });
  it("conoce la misma versión de la política que la web", () => {
    expect(all).toContain(`VERSION_POLITICA = "${PRIVACY_VERSION}"`);
  });
  it("solo llama funciones de la base que existen, con sus argumentos", () => {
    const used = [...all.matchAll(/rpc(?:<[^(]*>)?\("(\w+)"(?:,\s*\{([^}]*)\})?/g)];
    expect(used.length).toBeGreaterThan(8);
    for (const [, name, args = ""] of used) {
      expect(`${types}\n${migrations}`, name).toMatch(new RegExp(`\\b${name}\\b`));
      const sql = migrations.match(new RegExp(`FUNCTION\\s+(?:public\\.)?${name}\\s*\\(([^)]*)\\)`, "i"))?.[1] ?? "";
      for (const [, arg] of args.matchAll(/\b(p_\w+):/g)) expect(sql, `${name}(${arg})`).toContain(arg);
    }
  });
  it("no habla de planes, precios ni Whop", () => {
    for (const [file, text] of code) {
      if (file === "src/lib/textos.ts") continue; // Reconoce esos avisos del servidor para cambiarlos.
      expect(text, file).not.toMatch(/whop|\bPro\b|\/pro\b|US\$|plan gratis/i);
    }
  });
  it("no contiene claves privadas", () => {
    expect(all).not.toMatch(/service_role|sb_secret|LOVABLE_API_KEY|PRIVATE KEY/i);
  });
});

describe("app móvil: textos y avisos", () => {
  it("traduce los límites del servidor sin mencionar planes", () => {
    for (const m of ["Plan gratis: ya usaste tus 3 consultas de este mes. Hazte Pro.", "Plan gratis: hasta 50 libros.", "Función de Pro."]) expect(mensaje(new Error(m))).not.toMatch(/\bPro\b|plan/i);
    expect(mensaje(new TypeError("Network request failed"))).toContain("No hay conexión");
    expect(mensaje({ message: "duplicate key value violates unique constraint" })).toBe("No se pudo completar. Inténtalo de nuevo.");
    expect(mensaje(new Error("Libro no disponible."))).toBe("Libro no disponible.");
  });
  it("una política más nueva que la app ya aceptada no se vuelve a pedir", () => {
    expect(faltaPolitica(null, "2026-12-28")).toBe(true);
    expect(faltaPolitica("2026-01-01", "2026-12-28")).toBe(true);
    expect(faltaPolitica("2027-02-01", "2026-12-28")).toBe(false);
  });
  it("el recordatorio salta hoy si ya leyó o si la hora pasó", () => {
    const at = (h: number) => new Date(2026, 11, 29, h, 0);
    expect(proximosAvisos(at(9), 20, 30, false)[0].getDate()).toBe(29);
    expect(proximosAvisos(at(9), 20, 30, true)[0].getDate()).toBe(30);
    expect(proximosAvisos(at(21), 20, 30, false)[0].getDate()).toBe(30);
    expect(proximosAvisos(at(9), 20, 30, false)).toHaveLength(14);
  });
});

const calls = vi.hoisted(() => ({ saga: vi.fn(), other: vi.fn() }));
vi.mock("../src/lib/account.functions", () => ({ deleteMyAccount: calls.other }));
vi.mock("../src/lib/books.functions", () => ({ enrichBook: calls.other, recommendBook: calls.other }));
vi.mock("../src/lib/feedback.functions", () => ({ submitFeedback: calls.other }));
vi.mock("../src/lib/isbn.functions", () => ({ lookupIsbn: calls.other }));
vi.mock("../src/lib/membership.functions", () => ({ ensureMembership: calls.other }));
vi.mock("../src/lib/sagas.functions", () => ({ findSaga: calls.saga }));

describe("puerta de la app en la web", () => {
  afterEach(() => vi.clearAllMocks());
  const ask = async (name: string, body = '{"data":{"name":"Dune"}}', auth: string | null = "Bearer abc") => {
    const { mobileApi } = await import("../src/lib/mobile-api.server");
    const r = await mobileApi(new Request("https://koa.test/api/movil/x", { method: "POST", body, headers: auth ? { authorization: auth } : {} }), name);
    return [r.status, await r.json()] as const;
  };
  it("exige sesión y una acción conocida", async () => {
    expect((await ask("saga", undefined, null))[0]).toBe(401);
    expect((await ask("constructor"))[0]).toBe(404);
    expect((await ask("saga", "no-json"))[0]).toBe(400);
    expect((await ask("saga", JSON.stringify({ data: "x".repeat(70_000) })))[0]).toBe(413);
    expect(calls.saga).not.toHaveBeenCalled();
  });
  it("entrega los datos tal cual a la función de la web", async () => {
    calls.saga.mockResolvedValue({ saga: null, message: "No la encontré." });
    expect(await ask("saga")).toEqual([200, { result: { saga: null, message: "No la encontré." } }]);
    expect(calls.saga).toHaveBeenCalledWith({ data: { name: "Dune" } });
  });
  it("distingue sesión vencida de un aviso para la persona", async () => {
    calls.saga.mockRejectedValue(new Error("Unauthorized: Invalid token"));
    expect((await ask("saga"))[0]).toBe(401);
    calls.saga.mockRejectedValue(new Error("Espera un minuto."));
    expect(await ask("saga")).toEqual([400, { error: "Espera un minuto." }]);
  });
  it("la página de acceso no se guarda ni se indexa", async () => {
    const r = mobileAuthPage();
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(await r.text()).toContain("noindex");
  });
});
