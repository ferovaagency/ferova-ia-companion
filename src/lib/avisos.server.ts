import { sendLovableEmail } from "@lovable.dev/email-js";
import { AVISOS_DOMINIO, AVISOS_PARA, SITIOS_AVISO, armarAviso, avisoApartado, type DatosAviso, type SitioAviso } from "./avisos";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^[0-9a-f]{64}$/;

type Enviar = typeof sendLovableEmail;

async function rpc(sitio: SitioAviso, funcion: string, cuerpo: unknown): Promise<unknown> {
  const r = await fetch(`${sitio.url}/rest/v1/rpc/${funcion}`, {
    method: "POST",
    headers: { apikey: sitio.llave, "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`${funcion}: ${r.status}`);
  const texto = await r.text();
  return texto ? JSON.parse(texto) : null;
}

/**
 * La base de cada sitio llama aquí cuando entra una solicitud y manda solo
 * { sitio, id, token }. El contenido se lee de esa base con el token de un solo
 * aviso, así que una llamada inventada no envía nada. El destinatario es fijo.
 */
export async function recibirAviso(request: Request, enviar: Enviar = sendLovableEmail): Promise<Response> {
  const cuerpo = (await request.json().catch(() => null)) as { sitio?: unknown; id?: unknown; token?: unknown } | null;
  const clave = typeof cuerpo?.sitio === "string" ? cuerpo.sitio : "";
  const sitio = Object.hasOwn(SITIOS_AVISO, clave) ? SITIOS_AVISO[clave] : undefined;
  const id = typeof cuerpo?.id === "string" ? cuerpo.id : "";
  const token = typeof cuerpo?.token === "string" ? cuerpo.token : "";
  if (!sitio || !UUID.test(id) || !TOKEN.test(token)) return Response.json({ ok: false }, { status: 400 });

  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) {
    console.error("[avisos] Falta LOVABLE_API_KEY");
    return Response.json({ ok: false }, { status: 503 });
  }

  let datos: DatosAviso | null;
  try {
    datos = (await rpc(sitio, "aviso_correo_tomar", { p_id: id, p_token: token })) as DatosAviso | null;
  } catch (e) {
    console.error("[avisos] No se pudo leer", clave, e instanceof Error ? e.message : "");
    return Response.json({ ok: false }, { status: 502 });
  }
  // Token inválido, ya enviado o sin intentos: no se dice cuál.
  if (!datos) return Response.json({ ok: false }, { status: 404 });

  // Posible spam: no sale correo. La solicitud sigue en su tabla y el panel la
  // muestra en «Posible spam»; el motivo queda en `ultimo_error`.
  const spam = avisoApartado(clave, datos);
  if (spam) {
    await rpc(sitio, "aviso_correo_marcar", { p_id: id, p_token: token, p_error: `posible spam: ${spam}` }).catch((e) =>
      console.error("[avisos] No se pudo marcar", clave, id, e instanceof Error ? e.message : ""),
    );
    return Response.json({ ok: true, apartado: true });
  }

  const aviso = armarAviso(sitio, datos);
  let error: string | null = null;
  try {
    await enviar(
      {
        to: AVISOS_PARA,
        from: { name: `Avisos ${aviso.donde}`, address: `avisos@${AVISOS_DOMINIO}` },
        sender_domain: AVISOS_DOMINIO,
        ...(aviso.responderA ? { reply_to: aviso.responderA } : {}),
        subject: aviso.asunto,
        html: aviso.html,
        text: aviso.texto,
        purpose: "transactional",
        label: `aviso-${clave}`,
        idempotency_key: `aviso-${clave}-${id}`,
      },
      { apiKey },
    );
  } catch (e) {
    const { status, code, message } = (e ?? {}) as { status?: number; code?: string; message?: string };
    error = [status, code, message].filter(Boolean).join(" ").slice(0, 300) || "error de envío";
    console.error("[avisos] No se pudo enviar", clave, id, error);
  }
  await rpc(sitio, "aviso_correo_marcar", { p_id: id, p_token: token, p_error: error }).catch((e) =>
    console.error("[avisos] No se pudo marcar", clave, id, e instanceof Error ? e.message : ""),
  );
  return Response.json({ ok: !error }, { status: error ? 502 : 200 });
}
