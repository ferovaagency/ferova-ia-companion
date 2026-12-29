import { deleteMyAccount } from "./account.functions";
import { enrichBook, recommendBook } from "./books.functions";
import { submitFeedback } from "./feedback.functions";
import { lookupIsbn } from "./isbn.functions";
import { ensureMembership } from "./membership.functions";
import { findSaga } from "./sagas.functions";

type Call = (input: { data: never }) => Promise<unknown>;
/**
 * Acciones de la app móvil. Cada función valida su entrada y la identidad del lector
 * (requireSupabaseAuth lee el mismo encabezado Authorization de esta petición).
 * Las apps instaladas tardan en actualizarse: no renombrar ni quitar acciones.
 */
const ACTIONS: Record<string, Call> = {
  "preparar-cuenta": ensureMembership as unknown as Call,
  recomendar: recommendBook as Call,
  "completar-libro": enrichBook as Call,
  isbn: lookupIsbn as Call,
  saga: findSaga as Call,
  sugerencia: submitFeedback as Call,
  "eliminar-cuenta": deleteMyAccount as Call,
};
const MAX_BYTES = 64_000;

const reply = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

export async function mobileApi(request: Request, name: string): Promise<Response> {
  const action = Object.hasOwn(ACTIONS, name) ? ACTIONS[name] : undefined;
  if (!action) return reply(404, { error: "Esta función no está disponible. Actualiza la app." });
  if (!/^Bearer \S+$/.test(request.headers.get("authorization") ?? "")) return reply(401, { error: "Vuelve a iniciar sesión." });
  let data: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_BYTES) return reply(413, { error: "El texto es demasiado largo." });
    data = (JSON.parse(text) as { data?: unknown }).data;
  } catch {
    return reply(400, { error: "Datos no válidos." });
  }
  try {
    return reply(200, { result: (await action({ data: data as never })) ?? null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/^Unauthorized/.test(message)) return reply(401, { error: "Vuelve a iniciar sesión." });
    if (error instanceof Error && (error.name === "ZodError" || message.startsWith("["))) return reply(400, { error: "Datos no válidos." });
    return reply(400, { error: message || "No se pudo completar. Inténtalo de nuevo." });
  }
}
