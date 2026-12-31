/**
 * Filtro de spam de los formularios de Ferova.
 *
 * Suma señales y aparta el mensaje con 3 puntos o más. Un enlace solo vale 1, para
 * no perder a quien pega la dirección de su tienda. Aquí no se borra nada: quien
 * llama decide no mandar el correo o mostrarlo en «Posible spam».
 *
 * El mismo archivo está en tres repositorios: ferova-ia-companion (src/lib/spam.ts,
 * decide si sale el correo de aviso de todos los sitios), ferova-shine y
 * ferova-core-platform (separan la bandeja del panel). Si cambia, se copia a los tres.
 */
export type MensajeSpam = {
  nombre?: unknown;
  empresa?: unknown;
  mensaje?: unknown;
  /** Datos extra del formulario; de aquí salen `_trampa` y `_segundos`. */
  detalle?: unknown;
};

const texto = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

/** Minúsculas y sin tildes, para que cada regla se escriba una sola vez. */
const plano = (v: string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").replace(/’/g, "'");

const saltosDeMayuscula = (v: string) => (/^[A-Za-z]{10,}$/.test(v) ? (v.match(/[a-z](?=[A-Z])/g) ?? []).length : 0);

const REGLAS: [RegExp, number, string][] = [
  [/<a\s+href|\[url[=\]]|\[\/url\]|\[link=/, 3, "código de enlace"],
  [/(>>+|<<+|==+>|--+>|→|➡|👉)\s*https?:\/\//, 2, "enlace con flechas"],
  [/https?:\/\/([a-z0-9-]+\.)*(bit\.ly|tinyurl\.com|t\.me|telegra\.ph|cutt\.ly|is\.gd|goo\.su|clck\.ru|rb\.gy)\b|https?:\/\/[a-z0-9.-]+\.(ru|top|xyz|icu|click|cfd|sbs|monster)(?=[/\s]|$)/, 1, "enlace poco confiable"],
  // Le dice a quien lee que ganó algo. «Your reward program» es un tema, no una promesa.
  [/\byour (\w+ ){0,2}(prize|reward|winnings|payout|jackpot|bonus)\b(?! (program|system|app|page|case|scheme|structure|strateg|shop|store))|\byou('ve| have|r profile is|r account is)? (just )?(won|been (selected|chosen))\b|\b(tu|su) (premio|recompensa)\b|\b(has|ha) (ganado|sido (seleccionad|elegid|premiad)[oa])\b|\b(seu|teu) premio\b|\bvoce (ganhou|foi (selecionad|sortead)[oa])\b/, 2, "promete un premio"],
  [/\b(claim|collect|redeem|unlock|withdraw) (\w+ ){0,3}(reward|prize|bonus|gift|winnings|payout|funds)s?\b|\b(reclam|cobr|retir)\w* (\w+ ){0,3}(premio|recompensa|bono|fondos)s?\b/, 1, "pide reclamar algo"],
  [/\b(viagra|cialis|porn\w*|xxx|escorts?|sex ?(dating|cam)\w*|nudes)\b/, 2, "contenido para adultos o fármacos"],
  [/\b(casinos?|slots|betting|apuestas|bitcoins?|crypto\w*|cripto\w*|forex|btc|usdt|airdrop)\b/, 1, "apuestas o cripto"],
  [/\b(earn|make|making|gana|ganar|gane) (\w+ ){0,3}(usd ?)?[$€]? ?\d[\d.,]* ?[$€]? ?(\w+ )?(a|per|every|al|por|cada) (day|week|hour|dia|semana|hora)\b/, 1, "dinero fácil"],
  [/if you (do not|don't) (want|wish) to (receive|get|hear)|to (unsubscribe|opt[- ]?out)|si no (desea|quiere)s? recibir mas/, 2, "texto de envío masivo"],
];

/** Por qué parece spam, en palabras, o `null` si parece una solicitud normal. */
export function motivoSpam({ nombre, empresa, mensaje, detalle }: MensajeSpam): string | null {
  const n = texto(nombre, 300).trim();
  const m = texto(mensaje, 5000).trim();
  const t = plano([n, texto(empresa, 300), m].join(" ")).replace(/\s+/g, " ").trim();
  const d = (detalle && typeof detalle === "object" && !Array.isArray(detalle) ? detalle : {}) as Record<string, unknown>;
  const motivos: string[] = [];
  let puntos = 0;
  const sumar = (p: number, motivo: string) => { puntos += p; motivos.push(motivo); };

  if (typeof d["_trampa"] === "string" && d["_trampa"].trim()) sumar(3, "llenó el campo oculto");
  const s = d["_segundos"];
  if (typeof s === "number" && s >= 0 && s < 4) sumar(s < 2 ? 3 : 2, s < 2 ? "envío instantáneo" : "envío muy rápido");

  const enlaces = (t.match(/https?:\/\/|\bwww\./g) ?? []).length;
  if (enlaces) sumar(1, "trae enlace");
  if (enlaces > 3) sumar(1, "muchos enlaces");
  if (/https?:\/\//i.test(n)) sumar(3, "enlace en el nombre");
  for (const [regla, p, motivo] of REGLAS) if (regla.test(t)) sumar(p, motivo);

  const letras = (t.match(/\p{L}/gu) ?? []).length;
  if (letras > 20 && (t.match(/[а-яё]/g) ?? []).length > letras * 0.3) sumar(2, "texto en ruso");
  if (saltosDeMayuscula(m) >= 3) sumar(3, "letras al azar en el mensaje");
  if (saltosDeMayuscula(n) >= 4) sumar(2, "letras al azar en el nombre");

  return puntos >= 3 ? motivos.join(", ") : null;
}

/** Quita las señales internas (`_trampa`, `_segundos`) antes de mostrar los datos. */
export function sinSenales(detalle: Record<string, unknown> | null | undefined): Record<string, unknown> {
  return Object.fromEntries(Object.entries(detalle ?? {}).filter(([k]) => k !== "_trampa" && k !== "_segundos"));
}
