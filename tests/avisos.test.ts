import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AVISOS_PARA, SITIOS_AVISO, armarAviso, correoValido } from "../src/lib/avisos";
import { recibirAviso } from "../src/lib/avisos.server";

const id = "11111111-1111-4111-8111-111111111111";
const token = "a".repeat(64);
const pedir = (cuerpo: unknown) =>
  new Request("https://x.test/api/public/aviso", { method: "POST", body: JSON.stringify(cuerpo) });

describe("armarAviso", () => {
  it("escapa lo que escribió el visitante y no deja saltos de línea en el asunto", () => {
    const a = armarAviso(SITIOS_AVISO.web, {
      sitio: "ferova.com.co", nombre: "Ana\r\nBcc: x@x.co", correo: "ana@cliente.co", mensaje: "<script>1</script>\nHola",
    });
    expect(a.asunto).toBe("Nueva solicitud en ferova.com.co: Ana Bcc: x@x.co");
    expect(a.html).not.toContain("<script>");
    expect(a.html).toContain("&lt;script&gt;1&lt;/script&gt;<br>Hola");
    expect(a.html).toContain("https://ferova.com.co/admin");
    expect(a.responderA).toBe("ana@cliente.co");
  });
  it("sin correo válido lo dice y no pone a quién responder", () => {
    const a = armarAviso(SITIOS_AVISO.koa, { tipo: "Sugerencia", correo: "no es correo", mensaje: "Hola" });
    expect(a.responderA).toBeNull();
    expect(a.texto).toContain("no se puede responder");
  });
  it("rechaza direcciones que esconden otra", () => {
    for (const c of ["a@b", "a@b.co, c@d.co", "Ana <a@b.co>", "a@b.co\nBcc: c@d.co", "", null]) expect(correoValido(c)).toBeNull();
  });
});

describe("recibirAviso", () => {
  const llamadas: { url: string; cuerpo: Record<string, unknown> }[] = [];
  let datos: unknown;
  beforeEach(() => {
    llamadas.length = 0;
    datos = { sitio: "seoparaecommerce.co", nombre: "Ana", correo: "ana@cliente.co", mensaje: "Hola" };
    process.env.LOVABLE_API_KEY = "prueba";
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      llamadas.push({ url: String(url), cuerpo: JSON.parse(String(init.body)) });
      return new Response(String(url).endsWith("tomar") ? JSON.stringify(datos) : "", { status: 200 });
    }) as unknown as typeof fetch;
  });
  const original = globalThis.fetch;
  afterEach(() => { globalThis.fetch = original; });

  it("envía solo a la dirección fija, con respuesta a quien escribió, y lo marca", async () => {
    const enviar = vi.fn(async () => ({ success: true }));
    const r = await recibirAviso(pedir({ sitio: "web", id, token, to: "otro@x.co" }), enviar as never);
    expect(r.status).toBe(200);
    const correo = (enviar.mock.calls as unknown[][])[0]![0] as Record<string, unknown>;
    expect(correo.to).toBe(AVISOS_PARA);
    expect(correo.reply_to).toBe("ana@cliente.co");
    expect(correo.idempotency_key).toBe(`aviso-web-${id}`);
    expect(llamadas.map((l) => l.url.split("/").pop())).toEqual(["aviso_correo_tomar", "aviso_correo_marcar"]);
    expect(llamadas[1]!.cuerpo.p_error).toBeNull();
  });
  it("con token que la base no reconoce no envía nada", async () => {
    datos = null;
    const enviar = vi.fn();
    expect((await recibirAviso(pedir({ sitio: "web", id, token }), enviar as never)).status).toBe(404);
    expect(enviar).toHaveBeenCalledTimes(0);
  });
  it("si parece spam no envía nada y deja el motivo escrito", async () => {
    datos = { sitio: "seoparaecommerce.co", nombre: "Jennifer", correo: "x@gmail.com", mensaje: ">> https://enlace.example << claim your reward" };
    const enviar = vi.fn();
    const r = await recibirAviso(pedir({ sitio: "web", id, token }), enviar as never);
    expect(r.status).toBe(200);
    expect(enviar).toHaveBeenCalledTimes(0);
    expect(String(llamadas[1]!.cuerpo.p_error)).toMatch(/^posible spam: /);
  });
  it("rechaza sitios y datos inventados sin llamar a ninguna base", async () => {
    const enviar = vi.fn();
    for (const c of [null, {}, { sitio: "otro", id, token }, { sitio: "constructor", id, token }, { sitio: "web", id: "1", token }, { sitio: "web", id, token: "x" }])
      expect((await recibirAviso(pedir(c), enviar as never)).status).toBe(400);
    expect(llamadas.length).toBe(0);
    expect(enviar).toHaveBeenCalledTimes(0);
  });
  it("si el envío falla guarda el motivo para reintentar", async () => {
    const enviar = vi.fn(async () => { throw Object.assign(new Error("lleno"), { status: 429, code: "rate_limited" }); });
    expect((await recibirAviso(pedir({ sitio: "koa", id, token }), enviar as never)).status).toBe(502);
    expect(llamadas[1]!.cuerpo.p_error).toBe("429 rate_limited lleno");
  });
});
