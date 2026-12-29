import { AppState, Platform } from "react-native";
import { createClient, type User } from "@supabase/supabase-js";
import { almacenSesion } from "./almacen";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** Sin señal, una petición puede quedar colgada mucho tiempo. */
export function conLimite(ms: number): typeof fetch {
  return async (input, init) => {
    const control = new AbortController();
    const externo = init?.signal;
    if (externo?.aborted) control.abort();
    externo?.addEventListener("abort", () => control.abort());
    const reloj = setTimeout(() => control.abort(), ms);
    try { return await fetch(input, { ...init, signal: control.signal }); } finally { clearTimeout(reloj); }
  };
}

const red = conLimite(20_000);
/**
 * Con la sesión vencida y mala señal, supabase-js pediría los datos como visitante y la respuesta
 * vacía reemplazaría la biblioteca guardada. Se trata como falta de conexión.
 */
const soloConSesion: typeof fetch = (input, init) => {
  const visitante = new Headers(init?.headers).get("authorization") === `Bearer ${SUPABASE_KEY}`;
  if (visitante && String(input).includes("/rest/v1/")) return Promise.reject(new TypeError("Network request failed"));
  return red(input, init);
};
export const CLAVE_SESION = "sesion-auth-token";
/** La persona de la sesión guardada, sin esperar a la red. */
export async function usuarioGuardado(): Promise<User | null> {
  try { return (JSON.parse((await almacenSesion.getItem(CLAVE_SESION)) ?? "null") as { user?: User } | null)?.user ?? null; } catch { return null; }
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storageKey: CLAVE_SESION, storage: almacenSesion, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  global: { fetch: soloConSesion },
});

if (Platform.OS !== "web") {
  supabase.auth.startAutoRefresh();
  AppState.addEventListener("change", (s) => { if (s === "active") supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh(); });
}
