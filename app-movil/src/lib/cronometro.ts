import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import type { Book } from "@/compartido/types";
import { localDay } from "@/compartido/reading";
import { elapsedMs, parseTimer, pauseTimer, reconcile, type CloudSession, type TimerDraft } from "@/compartido/reader-timer";
import { rpc, zona } from "./datos";

export const sesionesAbiertas = () => rpc<CloudSession[]>("reader_session_list");
export type Cierre = { page: number; minutes: number; note: string; finish: boolean };

/**
 * Cronómetro de un libro: el mismo de la web (src/hooks/use-reading-session.ts).
 * Responde al instante en el teléfono y se guarda en la cuenta; sin conexión sigue contando.
 */
export function useCronometro(libro: Book, usuario: string) {
  const clave = `koa-timer:${usuario}:${libro.id}:${libro.reading_cycle}`;
  const nuevo = useCallback((from = libro.current_page): TimerDraft => ({
    id: Crypto.randomUUID(), bookId: libro.id, cycle: libro.reading_cycle, from, elapsed: 0, runningSince: null, page: String(from), note: "",
  }), [libro.id, libro.reading_cycle, libro.current_page]);
  const [draft, setDraft] = useState<TimerDraft>(nuevo);
  const [ahora, setAhora] = useState(Date.now());
  const [listo, setListo] = useState(false);
  const [soloAqui, setSoloAqui] = useState(false);
  const actual = useRef(draft);
  const cola = useRef<Promise<unknown>>(Promise.resolve());
  const disco = useRef<Promise<unknown>>(Promise.resolve());
  const cerrando = useRef(false);

  const escribir = useCallback((d: TimerDraft) => {
    actual.current = d;
    setDraft(d);
    setAhora(Date.now());
    // En fila: si se cruzaran, podría quedar guardado un estado anterior.
    disco.current = disco.current.then(() => AsyncStorage.setItem(clave, JSON.stringify(d))).catch(() => undefined);
  }, [clave]);

  const subir = useCallback(() => {
    cola.current = cola.current.then(async () => {
      const d = actual.current;
      if (!d.dirty) return;
      try {
        const sigue = await rpc<boolean>("reader_session_put", { p_id: d.id, p_book: d.bookId, p_cycle: d.cycle, p_from: d.from, p_elapsed: Math.floor(elapsedMs(d)), p_running: d.runningSince !== null });
        setSoloAqui(false);
        const u = actual.current;
        if (u.id !== d.id) return;
        if (sigue === false) escribir(nuevo());
        else if (u.elapsed === d.elapsed && u.runningSince === d.runningSince && u.from === d.from) escribir({ ...u, dirty: false, synced: true });
      } catch { setSoloAqui(true); }
    });
    return cola.current;
  }, [nuevo, escribir]);

  const aplicar = useCallback((d: TimerDraft) => { escribir({ ...d, dirty: true, synced: false }); void subir(); }, [subir, escribir]);

  const conciliar = useCallback(async () => {
    await cola.current;
    if (cerrando.current) return;
    const antes = actual.current;
    try {
      const nube = (await sesionesAbiertas()).find((s) => s.book_id === libro.id && s.cycle === libro.reading_cycle);
      // Si tocaste un botón mientras llegaba la respuesta, manda lo que acabas de hacer.
      if (actual.current !== antes || cerrando.current) return;
      setSoloAqui(false);
      const { draft: d, push } = reconcile(antes, nube ?? null);
      if (push && d) aplicar(d);
      else if (d !== antes) escribir(d ?? nuevo());
    } catch { setSoloAqui(true); }
  }, [aplicar, libro.id, libro.reading_cycle, nuevo, escribir]);

  const ref = useRef(conciliar);
  ref.current = conciliar;
  useEffect(() => {
    let vivo = true;
    void (async () => {
      const guardado = parseTimer(await AsyncStorage.getItem(clave).catch(() => null), libro.id, libro.reading_cycle);
      if (!vivo) return;
      if (guardado) { actual.current = guardado; setDraft(guardado); setAhora(Date.now()); }
      // Con mala señal no se bloquea la lectura: a los 6 segundos se puede empezar igual.
      await Promise.race([ref.current(), new Promise((r) => setTimeout(r, 6000))]);
      if (vivo) setListo(true);
    })();
    const estado = AppState.addEventListener("change", (s) => { if (s === "active") { setAhora(Date.now()); void ref.current(); } });
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => { vivo = false; estado.remove(); clearInterval(reloj); };
  }, [clave, libro.id, libro.reading_cycle]);
  // Mientras no haya conexión, se intenta guardar cada medio minuto.
  useEffect(() => {
    if (!soloAqui) return;
    const t = setInterval(() => void ref.current(), 30_000);
    return () => clearInterval(t);
  }, [soloAqui]);

  // El libro avanzó por otro lado y aquí no hay tiempo contado: se parte de ahí.
  useEffect(() => {
    const d = actual.current;
    if (listo && d.elapsed === 0 && d.runningSince === null && d.from !== libro.current_page) escribir({ ...d, from: libro.current_page, page: String(libro.current_page) });
  }, [listo, libro.current_page, escribir]);

  const iniciar = useCallback(() => { const d = actual.current; if (d.runningSince === null) aplicar({ ...d, runningSince: Date.now() }); }, [aplicar]);
  const pausar = useCallback(() => { if (actual.current.runningSince !== null) aplicar(pauseTimer(actual.current)); }, [aplicar]);
  /** Página y nota a medio escribir: solo en este teléfono. */
  const editar = useCallback((p: Partial<Pick<TimerDraft, "page" | "note">>) => escribir({ ...actual.current, ...p }), [escribir]);
  const usarPaginaActual = useCallback(() => aplicar({ ...actual.current, from: libro.current_page, page: String(libro.current_page) }), [aplicar, libro.current_page]);
  const descartar = useCallback(async () => {
    const id = actual.current.id;
    escribir(nuevo());
    await cola.current;
    await rpc("reader_session_discard", { p_id: id }).catch(() => setSoloAqui(true));
  }, [nuevo, escribir]);
  /** Registra la lectura. Repetir el mismo cierre no la duplica (recibo por id de sesión). */
  const cerrar = useCallback(async ({ page, minutes, note, finish }: Cierre, seguir = false) => {
    cerrando.current = true;
    try {
      await cola.current;
      const d = actual.current;
      const hasta = finish ? libro.pages || Math.max(libro.current_page, page) : page;
      await rpc("close_reader_session", { p_id: d.id, p_book: libro.id, p_cycle: libro.reading_cycle, p_from: d.from, p_to: hasta, p_minutes: minutes, p_day: localDay(), p_zone: zona(), p_note: note, p_finish: finish });
      const s = nuevo(hasta);
      if (seguir && !finish && !(libro.pages > 0 && hasta >= libro.pages)) aplicar({ ...s, runningSince: Date.now() });
      else escribir(s);
    } finally { cerrando.current = false; }
  }, [aplicar, libro, nuevo, escribir]);

  return { draft, transcurrido: elapsedMs(draft, ahora), leyendo: draft.runningSince !== null, listo, soloAqui, desfasado: listo && libro.current_page !== draft.from, iniciar, pausar, editar, usarPaginaActual, descartar, cerrar };
}
export type Cronometro = ReturnType<typeof useCronometro>;
