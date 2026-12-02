/**
 * Atribución de registros (primer contacto).
 * Un enlace como https://librero-ia.ferova.com.co/?ref=club-lectura o con
 * utm_source/utm_medium/utm_campaign deja la fuente guardada en este
 * navegador (30 días). Al crear la cuenta se copia a user_metadata y el
 * /admin la muestra por lector y en el resumen "Registros por fuente".
 */
export type Attribution = {
  ref?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  landing?: string;
  at: string;
};

const KEY = "koa_attribution";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;
const PARAMS = ["ref", "utm_source", "utm_medium", "utm_campaign"] as const;

/** Solo minúsculas, números, guion y guion bajo; máximo 60 caracteres. */
export function cleanTag(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const v = value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[\s.]+/g, "-")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 60);
  return v || undefined;
}

export function parseAttribution(
  search: string,
  path: string,
  now = new Date(),
): Attribution | null {
  const params = new URLSearchParams(search);
  const out: Attribution = { at: now.toISOString() };
  let found = false;
  for (const p of PARAMS) {
    const v = cleanTag(params.get(p));
    if (v) {
      out[p] = v;
      found = true;
    }
  }
  if (!found) return null;
  out.landing = path.slice(0, 120);
  return out;
}

/** Guarda la primera fuente vista (no la pisa mientras siga vigente). */
export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  try {
    const next = parseAttribution(window.location.search, window.location.pathname);
    if (!next) return;
    const current = readAttribution();
    if (current) return;
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* almacenamiento bloqueado: sin atribución */
  }
}

export function readAttribution(now = Date.now()): Attribution | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const a = JSON.parse(raw) as Attribution;
    if (!a?.at || now - Date.parse(a.at) > TTL_MS) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return a;
  } catch {
    return null;
  }
}

/** Campos para user_metadata (prefijo koa_ para no chocar con los del proveedor). */
export function attributionMetadata(a: Attribution | null): Record<string, string> {
  if (!a) return {};
  const meta: Record<string, string> = { koa_attributed_at: a.at };
  if (a.ref) meta.koa_ref = a.ref;
  if (a.utm_source) meta.koa_utm_source = a.utm_source;
  if (a.utm_medium) meta.koa_utm_medium = a.utm_medium;
  if (a.utm_campaign) meta.koa_utm_campaign = a.utm_campaign;
  if (a.landing) meta.koa_landing = a.landing;
  return meta;
}

/** Etiqueta de fuente para el admin: ref manda; si no, utm_source[/campaign]. */
export function sourceLabel(meta: Record<string, unknown> | null | undefined): string | null {
  if (!meta) return null;
  const s = (k: string) =>
    typeof meta[k] === "string" && meta[k] ? (meta[k] as string) : undefined;
  if (s("koa_ref")) return s("koa_ref")!;
  if (s("koa_utm_source"))
    return [s("koa_utm_source"), s("koa_utm_campaign")].filter(Boolean).join(" / ");
  return null;
}

/** Tras un alta con Google: si la cuenta es nueva y aún no tiene fuente, se la pone. */
export function shouldTagNewUser(
  meta: Record<string, unknown> | null | undefined,
  createdAt: string | undefined,
  now = Date.now(),
): boolean {
  if (!createdAt || (meta && (meta.koa_ref || meta.koa_utm_source))) return false;
  return now - Date.parse(createdAt) < 60 * 60 * 1000;
}

export function clearAttribution(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nada */
  }
}
