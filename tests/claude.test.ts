import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aiAvailable, aiText } from "../src/lib/claude.server";

const realFetch = globalThis.fetch;
const realEnv = { ...process.env };
let calls: { url: string; headers: Headers; body: any }[] = [];

function claudeAnswers(status: number, body: unknown) {
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
}
const message = (stop_reason: string, ...content: unknown[]) => ({ id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6", stop_reason, content, usage: { input_tokens: 1, output_tokens: 1 } });
const text = (value: string) => ({ type: "text", text: value });
const lovable = async () => "respuesta de Lovable";

describe("IA con la llave propia de Claude", () => {
  beforeEach(() => {
    calls = [];
    process.env.ANTHROPIC_API_KEY = "llave-de-prueba";
    process.env.LOVABLE_API_KEY = "otra-de-prueba";
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    process.env = { ...realEnv };
  });

  it("contesta Claude y no gasta créditos de Lovable", async () => {
    claudeAnswers(200, message("end_turn", { type: "thinking", thinking: "", signature: "x" }, text(" hola ")));
    expect(await aiText({ system: "reglas", prompt: "pregunta" }, async () => { throw new Error("no debía llamarse"); })).toBe("hola");
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain("api.anthropic.com/v1/messages");
    expect(calls[0].headers.get("anthropic-beta")).toContain("server-side-fallback-2026-07-01");
    expect(calls[0].body).toMatchObject({ model: "claude-opus-5-6", system: "reglas", fallbacks: "default", output_config: { effort: "low" } });
    expect(calls[0].body).not.toHaveProperty("temperature");
  });

  it("envía la foto como imagen", async () => {
    claudeAnswers(200, message("end_turn", text("{}")));
    await aiText({ prompt: "lee", image: "data:image/png;base64,QUJD" }, lovable);
    expect(calls[0].body.messages[0].content[0]).toEqual({ type: "image", source: { type: "base64", media_type: "image/png", data: "QUJD" } });
    expect(calls[0].body).not.toHaveProperty("system");
  });

  it("sin llave sigue la IA de Lovable", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    claudeAnswers(200, message("end_turn", text("no")));
    expect(await aiText({ prompt: "x" }, lovable)).toBe("respuesta de Lovable");
    expect(calls).toHaveLength(0);
  });

  it("con el crédito agotado sigue la IA de Lovable", async () => {
    claudeAnswers(400, { type: "error", error: { type: "invalid_request_error", message: "Your credit balance is too low to access the Anthropic API." } });
    expect(await aiText({ prompt: "x" }, lovable)).toBe("respuesta de Lovable");
    expect(calls).toHaveLength(1);
  });

  it.each(["refusal", "max_tokens"])("una respuesta cortada (%s) no se usa", async (reason) => {
    claudeAnswers(200, message(reason, text("a medias")));
    expect(await aiText({ prompt: "x" }, lovable)).toBe("respuesta de Lovable");
  });

  it("sin la de Lovable, el error de Claude llega a quien llama", async () => {
    delete process.env.LOVABLE_API_KEY;
    claudeAnswers(400, { type: "error", error: { type: "invalid_request_error", message: "sin saldo" } });
    await expect(aiText({ prompt: "x" }, lovable)).rejects.toThrow("sin saldo");
    expect(aiAvailable()).toBe(true);
    delete process.env.ANTHROPIC_API_KEY;
    expect(aiAvailable()).toBe(false);
  });
});
