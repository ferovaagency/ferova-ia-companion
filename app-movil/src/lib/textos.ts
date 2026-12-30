// Mensajes para la persona. Sin dependencias de la app, para poder probarlos solos.

const texto = (error: unknown) =>
  error instanceof Error ? error.message
    : error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message)
      : typeof error === "string" ? error : "";

export const sinConexion = (error: unknown) => /network request failed|failed to fetch|fetch failed|load failed|timed? ?out|aborted|sin conexión/i.test(texto(error));

/** La app no vende nada: los avisos de límites del servidor se dicen sin hablar de planes ni precios. */
export function mensaje(error: unknown): string {
  const m = texto(error);
  if (sinConexion(error)) return "No hay conexión. Inténtalo de nuevo cuando vuelva.";
  if (/suscripci[oó]n/i.test(m) && /cancela/i.test(m)) return "Tienes una suscripción activa. Cancélala donde la contrataste y vuelve a intentarlo.";
  if (/\bPro\b|plan gratis|whop/i.test(m)) {
    if (/de este mes/i.test(m)) return "Ya usaste tus consultas de este mes. Se renuevan el día 1.";
    if (/hasta 50 libros/i.test(m)) return "Llegaste al máximo de libros de tu biblioteca.";
    return "Esta función no está disponible en la app.";
  }
  if (!m || /schema cache|does not exist|PGRST|violates|JWT|JSON|undefined|null value/i.test(m)) return "No se pudo completar. Inténtalo de nuevo.";
  return m;
}

export function mensajeAcceso(error: unknown): string {
  const m = texto(error);
  if (sinConexion(error)) return "No hay conexión. Inténtalo de nuevo cuando vuelva.";
  if (/invalid login/i.test(m)) return "Correo o contraseña incorrectos.";
  if (/not confirmed/i.test(m)) return "Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.";
  if (/already registered/i.test(m)) return "Ya hay una cuenta con ese correo. Entra o recupera tu contraseña.";
  if (/rate|seconds/i.test(m)) return "Hiciste varios intentos seguidos. Espera un minuto.";
  if (/weak|at least|pwned|leaked/i.test(m)) return "Esa contraseña es fácil de adivinar. Usa una más larga, con letras y números.";
  return "No pudimos completar el acceso. Inténtalo de nuevo.";
}

export const libros = (n: number) => `${n} ${n === 1 ? "libro" : "libros"}`;
export const ESTADOS = { READING: "Leyendo", TBR: "Por leer", READ: "Leídos", PAUSED: "En pausa", ABANDONED: "Abandonados" } as const;
export const ESTADO = { READING: "Leyendo", TBR: "Por leer", READ: "Leído", PAUSED: "En pausa", ABANDONED: "Abandonado" } as const;

/** Hay que pedir la política si falta o es anterior a la que conoce la app; una posterior ya vale. */
export const faltaPolitica = (aceptada: string | null | undefined, actual: string) => !aceptada || aceptada < actual;

/** Días de los próximos recordatorios. Si ya leyó hoy, empieza mañana. */
export function proximosAvisos(ahora: Date, hora: number, minuto: number, leyoHoy: boolean, cuantos = 14): Date[] {
  const dias: Date[] = [];
  for (let i = 0; dias.length < cuantos; i++) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i, hora, minuto);
    if ((i === 0 && leyoHoy) || d <= ahora) continue;
    dias.push(d);
  }
  return dias;
}
