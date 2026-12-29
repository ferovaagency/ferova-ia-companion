import process from "node:process";
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-6";

export type AiRequest = {
  system?: string;
  prompt: string;
  /** Imagen ya validada por decodeImage, como data URL. */
  image?: string;
};

/** Hay alguna IA disponible: la llave propia de Claude o la de Lovable. */
export const aiAvailable = () => Boolean(process.env.ANTHROPIC_API_KEY || process.env.LOVABLE_API_KEY);

function content({ prompt, image }: AiRequest): Anthropic.Beta.BetaContentBlockParam[] {
  const text = { type: "text" as const, text: prompt };
  if (!image) return [text];
  const [, mime, data] = image.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s) ?? [];
  if (!data) throw new Error("Imagen no válida para Claude");
  return [
    { type: "image", source: { type: "base64", media_type: mime as "image/png", data } },
    text,
  ];
}

export async function askClaude(request: AiRequest, apiKey: string): Promise<string> {
  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 90_000 });
  const reply = await client.beta.messages.create({
    model: MODEL,
    // Incluye lo que el modelo piensa antes de contestar, no solo la respuesta.
    max_tokens: 8000,
    output_config: { effort: "low" },
    // Si un filtro de seguridad rechaza la consulta, la contesta otro modelo de Claude.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    ...(request.system ? { system: request.system } : {}),
    messages: [{ role: "user", content: content(request) }],
  });
  if (reply.stop_reason !== "end_turn") throw new Error(`Claude se detuvo: ${reply.stop_reason}`);
  const text = reply.content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("")
    .trim();
  if (!text) throw new Error("Claude no devolvió texto");
  return text;
}

/**
 * Pide la respuesta a la API de Claude con la llave propia. Si la llave falta, el crédito
 * del mes se acabó o Claude falla, contesta la IA de Lovable, como antes.
 */
export async function aiText(request: AiRequest, lovable: () => Promise<string>): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    try {
      return await askClaude(request, apiKey);
    } catch (error) {
      console.error("[claude]", error instanceof Error ? error.message : error);
      if (!process.env.LOVABLE_API_KEY) throw error;
    }
  }
  return lovable();
}
