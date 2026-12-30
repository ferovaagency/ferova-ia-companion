import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { SITIO } from "./config";
import { supabase } from "./supabase";

const url64 = (t: string) => t.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const normal64 = (t: string) => { const s = t.replace(/-/g, "+").replace(/_/g, "/"); return s + "=".repeat((4 - (s.length % 4)) % 4); };

/**
 * Entrar con Google o Apple por la página puente de la web (src/lib/mobile-auth.server.ts).
 * La sesión vuelve cifrada con una clave que solo conoce esta app. Devuelve false si se canceló.
 */
export async function entrarCon(proveedor: "google" | "apple"): Promise<boolean> {
  const clave = await Crypto.AESEncryptionKey.generate(256);
  const estado = Crypto.randomUUID();
  const inicio = `${SITIO}/auth/movil#${new URLSearchParams({ k: url64(await clave.encoded("base64")), s: estado, p: proveedor })}`;
  const r = await WebBrowser.openAuthSessionAsync(inicio, "leeconkoa://entrar", { preferEphemeralSession: false });
  if (r.type !== "success") return false;
  const vuelta = new URLSearchParams(r.url.split("?")[1]?.split("#")[0] ?? "");
  const error = vuelta.get("error"), datos = vuelta.get("d");
  if (vuelta.get("s") !== estado) throw new Error("El acceso venció. Inténtalo de nuevo.");
  if (error === "access_denied") return false;
  if (error || !datos) throw new Error("No pudimos completar el acceso.");
  const sellado = Crypto.AESSealedData.fromCombined(normal64(datos), { ivLength: 12, tagLength: 16 });
  const claro = await Crypto.aesDecryptAsync(sellado, clave, { output: "bytes" });
  const { a, r: renovar } = JSON.parse(String.fromCharCode(...(claro as Uint8Array))) as { a: string; r: string };
  const { error: fallo } = await supabase.auth.setSession({ access_token: a, refresh_token: renovar });
  if (fallo) throw fallo;
  return true;
}
