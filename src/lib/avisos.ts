// Avisos por correo de las solicitudes que entran a los sitios de Ferova.
// Parte pura (sin red): qué sitios pueden avisar y cómo se arma cada correo.
import { motivoSpam, sinSenales } from "./spam";

/** A dónde llegan todos los avisos. Nunca se toma de la petición. */
export const AVISOS_PARA = "gerencia@seoparaecommerce.co";

/** Dominio de envío verificado en Lovable (Más > Emails de este proyecto). */
export const AVISOS_DOMINIO = "notify.librero-ia.ferova.com.co";

export type SitioAviso = {
  nombre: string;
  /** Base de datos de donde se lee el aviso. */
  url: string;
  /** Llave pública (publishable): la misma que ya va en el navegador de cada sitio. */
  llave: string;
  /** Dónde se atiende la solicitud, según el origen que guarda la base. */
  panel: Record<string, string>;
};

export const SITIOS_AVISO: Record<string, SitioAviso> = {
  koa: {
    nombre: "Lee con Koa",
    url: "https://vejaklrqpnfyyelrbbmz.supabase.co",
    llave: "sb_publishable_Ig_77vBqIZxd47dbFt3QAQ_TqP47KS4",
    panel: { "*": "https://librero-ia.ferova.com.co/admin" },
  },
  one: {
    nombre: "Ferova One",
    url: "https://izkhdzzyqfopjveaagwk.supabase.co",
    llave: "sb_publishable_xqtnBMKSFDZkMX1gN-N33A_s3ivXEwI",
    panel: { "*": "https://one.ferova.com.co" },
  },
  // seoparaecommerce.co y ferova.com.co comparten base: el origen viene en cada fila.
  web: {
    nombre: "ferova.com.co",
    url: "https://lknzbundoabbhoaypnwr.supabase.co",
    llave: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxrbnpidW5kb2FiYmhvYXlwbndyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM0MzMzNjgsImV4cCI6MjA4OTAwOTM2OH0.BuefxuNUG3JfNrGE80rWKCq9UvflpYTe4utiqbzKEbg",
    panel: {
      "ferova.com.co": "https://ferova.com.co/admin",
      "*": "https://seoparaecommerce.co/admin/leads",
    },
  },
};

export type DatosAviso = {
  /** Sitio concreto, si la base sirve a más de uno (p. ej. "seoparaecommerce.co"). */
  sitio?: string | null;
  /** Qué llegó: "Formulario de contacto", "Sugerencia"… */
  tipo?: string | null;
  nombre?: string | null;
  correo?: string | null;
  telefono?: string | null;
  empresa?: string | null;
  mensaje?: string | null;
  /** Campos propios de cada formulario. */
  detalle?: Record<string, unknown> | null;
};

const CORREO = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\.]{2,}$/;

const linea = (v: unknown, max: number) =>
  String(v ?? "").replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, max);

const parrafo = (v: unknown, max: number) =>
  String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max);

const escapar = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function correoValido(v: unknown): string | null {
  const s = String(v ?? "").trim();
  return s.length <= 254 && CORREO.test(s) ? s : null;
}

/**
 * Por qué un aviso no debe salir por correo, o `null` si sale.
 * Ferova One pide cuenta en todos sus envíos y un reporte de perfil puede citar el
 * spam que denuncia: ninguno se filtra.
 */
export function avisoApartado(clave: string, datos: DatosAviso): string | null {
  if (clave === "one" || datos.tipo === "Reporte de un perfil") return null;
  return motivoSpam(datos);
}

export function armarAviso(sitio: SitioAviso, datos: DatosAviso) {
  const donde = linea(datos.sitio, 60) || sitio.nombre;
  const quien = linea(datos.nombre, 80) || linea(datos.empresa, 80) || correoValido(datos.correo) || "";
  const tipo = linea(datos.tipo, 80) || "Solicitud";
  const responderA = correoValido(datos.correo);
  const panel = sitio.panel[donde] ?? sitio.panel["*"] ?? "";

  const campos: [string, string][] = [
    ["Qué llegó", tipo],
    ["Nombre", linea(datos.nombre, 160)],
    ["Correo", linea(datos.correo, 254)],
    ["Teléfono", linea(datos.telefono, 60)],
    ["Empresa", linea(datos.empresa, 200)],
    ["Mensaje", parrafo(datos.mensaje, 5000)],
    ...Object.entries(sinSenales(datos.detalle))
      .slice(0, 20)
      .filter(([, v]) => v !== null && v !== "" && typeof v !== "object")
      .map(([k, v]): [string, string] => [linea(k, 60), parrafo(v, 1000)]),
  ];
  const llenos = campos.filter(([, v]) => v);
  const pie = responderA
    ? "Responde este correo y tu respuesta le llega a esa persona."
    : "No dejó un correo válido: este aviso no se puede responder.";

  const asunto = `Nueva solicitud en ${donde}${quien ? `: ${quien}` : ""}`.slice(0, 180);
  const texto = [
    asunto, "", ...llenos.map(([k, v]) => `${k}: ${v}`), "", pie, ...(panel ? [`Verla en el panel: ${panel}`] : []),
  ].join("\n");
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#ffffff;font-family:Arial,sans-serif;color:#1f1e2b">
<div style="max-width:560px;margin:0 auto;padding:24px">
<h1 style="font-size:20px;line-height:1.3;margin:0 0 16px">${escapar(asunto)}</h1>
${llenos
  .map(
    ([k, v]) =>
      `<p style="margin:0 0 12px;font-size:15px;line-height:1.5"><strong>${escapar(k)}</strong><br>${escapar(v).replace(/\n/g, "<br>")}</p>`,
  )
  .join("\n")}
<p style="margin:20px 0 12px;font-size:15px;line-height:1.5">${pie}</p>
${panel ? `<p style="margin:0;font-size:15px"><a href="${panel}" style="color:#2f2d56">Verla en el panel</a></p>` : ""}
</div></body></html>`;
  return { asunto, texto, html, responderA, donde };
}
