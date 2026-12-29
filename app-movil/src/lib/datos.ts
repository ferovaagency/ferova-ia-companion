import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Completion } from "@/compartido/completion";
import type { Book, BookStatus } from "@/compartido/types";
import type { FoundSaga } from "@/compartido/sagas";
import { localDay, readingStreak } from "@/compartido/reading";
import { supabase } from "./supabase";
import { useUsuario } from "./sesion";

export type Deseo = { id: string; title: string; author: string; cover_url: string | null; description: string; created_at: string };
export type Sesion = { id: string; book_id: string; day: string; minutes: number | null; from_page: number; to_page: number };
export type EnlaceDeseos = { token: string; name: string; message: string; show_reading: boolean };
type Respuesta = PromiseLike<{ data: unknown; error: unknown }>;

export const zona = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const ok = <T,>({ data, error }: { data: T; error: unknown }) => { if (error) throw error; return data; };
/** Todas las filas: la base entrega como máximo 1000 por consulta. */
async function todas<T>(pagina: (desde: number, hasta: number) => Respuesta): Promise<T[]> {
  const filas: T[] = [];
  for (let i = 0; ; i += 500) {
    const { data, error } = await pagina(i, i + 499);
    if (error) throw error;
    filas.push(...(data as T[]));
    if ((data as T[]).length < 500) return filas;
  }
}

const useDatos = <T,>(clave: string, leer: (usuario: string) => Promise<T>, staleTime = 30_000) => {
  const { id } = useUsuario();
  return useQuery({ queryKey: [id, clave], queryFn: () => leer(id), staleTime });
};
export const useLibros = () => useDatos("libros", () => todas<Book>((a, b) => supabase.from("books").select("*").order("created_at", { ascending: false }).order("id").range(a, b)));
export const useTerminados = () => useDatos("terminados", () => todas<Completion>((a, b) => supabase.from("completed_readings").select("*").order("finished_at", { ascending: false }).order("book_id").order("cycle").range(a, b)));
export const useSesiones = () => useDatos("sesiones", () => todas<Sesion>((a, b) => supabase.from("reading_sessions").select("id,book_id,day,minutes,from_page,to_page").order("day", { ascending: false }).order("id").range(a, b)));
export const useDeseos = () => useDatos("deseos", () => todas<Deseo>((a, b) => supabase.from("reader_wishes").select("*").order("created_at", { ascending: false }).order("id").range(a, b)));
export const useSagasBuscadas = () => useDatos("sagas", async () => ok(await supabase.from("reader_sagas").select("id,name,author,books").order("name")) as FoundSaga[]);
export const useMetas = () => useDatos("metas", async () => ok(await supabase.from("reader_goals").select("year,goal").order("year")) as { year: number; goal: number }[]);
export const usePerfil = () => useDatos("perfil", async (id) => ok(await supabase.from("profiles").select("id,display_name,privacy_version,contact_consent").eq("id", id).maybeSingle()) as { id: string; display_name: string | null; privacy_version: string | null; contact_consent: boolean } | null);
export const useEnlace = () => useDatos("enlace", async () => ok(await supabase.from("reader_wish_links").select("token,name,message,show_reading").maybeSingle()) as EnlaceDeseos | null);

/** Racha de días seguidos y si hoy ya hubo lectura. */
export function useRacha() {
  const sesiones = useSesiones(), terminados = useTerminados();
  const hoy = localDay();
  const dias = [...(sesiones.data ?? []).map((s) => s.day), ...(terminados.data ?? []).flatMap((c) => (c.streak_day ? [c.streak_day] : []))];
  return { racha: readingStreak(dias, hoy), leyoHoy: dias.includes(hoy), lista: Boolean(sesiones.data && terminados.data) };
}

/** Vuelve a pedir los datos que cambiaron. */
export function useRefrescar() {
  const cache = useQueryClient();
  const { id } = useUsuario();
  return (...claves: string[]) => Promise.all(claves.map((c) => cache.invalidateQueries({ queryKey: [id, c] }))).then(() => undefined);
}
export const LECTURA = ["libros", "sesiones", "terminados"];

export async function rpc<T = void>(nombre: string, args: object = {}): Promise<T> {
  return ok(await supabase.rpc(nombre, args)) as T;
}

export async function agregarLibro(usuario: string, libro: Partial<Book> & { title: string }): Promise<Book> {
  const { data, error } = await supabase.from("books").insert({ ...libro, user_id: usuario }).select("*").single();
  if (error) throw error.code === "23505" ? new Error("Ese libro ya está en tu biblioteca.") : error;
  return data as Book;
}
export async function editarLibro(id: string, campos: Partial<Book>) {
  ok(await supabase.from("books").update(campos).eq("id", id));
}
/** Igual que markRead en la web: hoy cuenta como día de lectura; una fecha pasada, no. */
export async function marcarLeido(libro: Book, dia: string) {
  const hoy = localDay();
  if (libro.status === "READING" && dia === hoy) {
    await rpc("finish_active_book", { p_book: libro.id, p_cycle: libro.reading_cycle, p_zone: zona() });
    return;
  }
  ok(await supabase.from("books").update({ status: "READ", finished_reading_at: new Date().toISOString(), current_page: libro.pages || 0 }).eq("id", libro.id).eq("status", libro.status));
  if (dia !== hoy) {
    const fresco = ok(await supabase.from("books").select("id,reading_cycle").eq("id", libro.id).single()) as Pick<Book, "id" | "reading_cycle">;
    await rpc("set_finished_date", { p_book: fresco.id, p_cycle: fresco.reading_cycle, p_day: dia, p_zone: zona() });
  }
}
export async function cambiarEstado(libro: Book, status: Exclude<BookStatus, "READ">) {
  const campos: Partial<Book> = { status };
  if (status === "READING") campos.started_reading_at = libro.started_reading_at ?? new Date().toISOString();
  if (status === "TBR") Object.assign(campos, { started_reading_at: null, finished_reading_at: null, reading_speed_days: null, current_page: 0 });
  ok(await supabase.from("books").update(campos).eq("id", libro.id).eq("status", libro.status));
}
export async function agregarDeseo(usuario: string, d: { title: string; author: string; cover_url?: string | null; description?: string }) {
  const { error } = await supabase.from("reader_wishes").insert({ user_id: usuario, title: d.title, author: d.author, cover_url: d.cover_url ?? null, description: d.description ?? "" });
  // Ya estaba en la lista: el resultado es el mismo.
  if (error && error.code !== "23505") throw error;
}
