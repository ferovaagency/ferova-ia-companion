// Valores públicos: la clave publicable solo permite lo que autorizan las políticas de la base.
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://vejaklrqpnfyyelrbbmz.supabase.co";
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_Ig_77vBqIZxd47dbFt3QAQ_TqP47KS4";
export const SITIO = process.env.EXPO_PUBLIC_SITIO ?? "https://librero-ia.ferova.com.co";
/** Versión de la política que conoce esta app (src/lib/legal.ts de la web). */
export const VERSION_POLITICA = "2026-12-28";
/** Se enciende cuando «Iniciar sesión con Apple» esté activo en Lovable. Apple lo exige si hay acceso con Google. */
export const APPLE_ACTIVO = process.env.EXPO_PUBLIC_APPLE === "1";
