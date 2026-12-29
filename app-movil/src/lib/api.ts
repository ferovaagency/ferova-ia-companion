import type { EnrichedBook, RecommendationResult } from "@/compartido/types";
import type { FoundSaga } from "@/compartido/sagas";
import { SITIO } from "./config";
import { conLimite, supabase } from "./supabase";

type Edicion = { title: string; authors?: { name: string }[]; number_of_pages?: number; cover?: { medium?: string } };

/** Funciones del servidor de la web (src/lib/mobile-api.server.ts). */
async function llamar<T>(accion: string, data: unknown = null, ms = 30_000): Promise<T> {
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) throw new Error("Vuelve a iniciar sesión.");
  const r = await conLimite(ms)(`${SITIO}/api/movil/${accion}`, {
    method: "POST",
    headers: { authorization: `Bearer ${s.session.access_token}`, "content-type": "application/json" },
    body: JSON.stringify({ data }),
  });
  const cuerpo = (await r.json().catch(() => null)) as { result?: T; error?: string } | null;
  if (!r.ok || !cuerpo) throw new Error(cuerpo?.error ?? "No se pudo completar. Inténtalo de nuevo.");
  return cuerpo.result as T;
}

export const api = {
  prepararCuenta: () => llamar<unknown>("preparar-cuenta"),
  // La biblioteca no se envía: el servidor lee la de la cuenta.
  recomendar: (d: { userRequest: string; exclude: string[]; direction: "similar" | "different" | null }) =>
    llamar<RecommendationResult>("recomendar", { ...d, books: [] }, 120_000),
  completarLibro: (title: string, author?: string) => llamar<EnrichedBook>("completar-libro", { title, author: author || undefined }, 60_000),
  isbn: (isbn: string) => llamar<{ edition: Edicion | null; unavailable: boolean }>("isbn", isbn, 40_000),
  saga: (name: string, author = "") => llamar<{ saga: FoundSaga | null; message?: string }>("saga", { name, author }, 90_000),
  sugerencia: (message: string, type: "suggestion" | "bug" | "other" = "suggestion") => llamar<{ ok: boolean }>("sugerencia", { type, message }),
  eliminarCuenta: () => llamar<unknown>("eliminar-cuenta", { confirm: "ELIMINAR" }, 90_000),
};
