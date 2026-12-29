import { useState } from "react";
import { View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { localDay } from "@/compartido/reading";
import type { BookStatus } from "@/compartido/types";
import { cambiarEstado, LECTURA, marcarLeido, useLibros, useRefrescar, useTerminados } from "@/lib/datos";
import { confirmar, vibrar } from "@/lib/dispositivo";
import { supabase } from "@/lib/supabase";
import { ESTADO, mensaje } from "@/lib/textos";
import { Avance } from "@/ui/avance";
import { Aviso, Barra, Boton, Cargando, Chip, Chips, Estrellas, Fila, Hoja, Pantalla, Portada, T, Tarjeta } from "@/ui/basicos";
import { C } from "@/ui/tema";
import { Valorar } from "@/ui/valorar";

const fecha = (d: string | null) => (d ? new Date(d).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }) : null);
export default function Libro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, isFetching } = useLibros();
  const { data: terminados = [] } = useTerminados();
  const refrescar = useRefrescar();
  const [ventana, setVentana] = useState<"valorar" | "terminado" | "avance" | "fecha" | null>(null);
  const [dia, setDia] = useState(new Date());
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const libro = data?.find((b) => b.id === id);
  if (!libro) return <Pantalla arriba={false}>{isFetching || !data ? <Cargando /> : <T>Este libro ya no está en tu biblioteca.</T>}</Pantalla>;
  const lecturas = terminados.filter((t) => t.book_id === libro.id);
  const hacer = async (fn: () => Promise<unknown>, despues?: () => void) => {
    setOcupado(true); setError("");
    try { await fn(); await refrescar(...LECTURA); despues?.(); } catch (e) { setError(mensaje(e)); } finally { setOcupado(false); }
  };
  const pasar = async (s: Exclude<BookStatus, "READ">) => {
    if (s === libro.status) return;
    if (s === "TBR" && libro.current_page > 0 && !(await confirmar("¿Volver a «Por leer»?", "Se reinicia tu página actual. Tu historial de lectura se conserva.", "Reiniciar"))) return;
    if (libro.status === "READ" && s === "READING" && !(await confirmar("¿Releer este libro?", "Empieza una lectura nueva desde el principio. La anterior queda en tu historial.", "Releer"))) return;
    void hacer(() => cambiarEstado(libro, s), () => vibrar());
  };
  const eliminar = async () => {
    if (await confirmar(`¿Eliminar «${libro.title}»?`, "Se borran también sus sesiones, notas y reseña. No se puede deshacer.", "Eliminar", true))
      void hacer(async () => { const { error } = await supabase.from("books").delete().eq("id", libro.id); if (error) throw error; }, () => router.back());
  };
  return (
    <Pantalla arriba={false} refrescar={() => refrescar(...LECTURA)}>
      <Fila style={{ alignItems: "flex-start", gap: 16 }}>
        <Portada libro={libro} ancho={112} />
        <View style={{ flex: 1, gap: 6 }}>
          <T t="sub">{libro.title}</T><T t="tenue">{libro.author}</T>
          <T t="tenue">{[libro.genre, libro.pages ? `${libro.pages} páginas` : ""].filter(Boolean).join(" · ")}</T>
          {libro.series_name && <T t="ceja">{libro.series_name}{libro.series_index ? ` · ${libro.series_index}` : ""}</T>}
        </View>
      </Fila>
      <Tarjeta>
        <T t="fuerte">Estado</T>
        <Chips>{(["TBR", "READING", "PAUSED", "ABANDONED"] as const).map((s) => <Chip key={s} activo={libro.status === s} onPress={() => { if (!ocupado) void pasar(s); }}>{ESTADO[s]}</Chip>)}<Chip activo={libro.status === "READ"} onPress={() => { if (libro.status !== "READ" && !ocupado) { setDia(new Date()); setVentana("fecha"); } }}>Leído</Chip></Chips>
        {libro.status === "READING" && <>
          {libro.pages > 0 && <Barra valor={libro.current_page} total={libro.pages} color={C.menta} etiqueta="Progreso" />}
          <T t="tenue">Página {libro.current_page}{libro.pages > 0 ? ` de ${libro.pages}` : ""}</T>
          <Boton icono="create-outline" tipo="segundo" onPress={() => setVentana("avance")}>Anotar mi página</Boton>
        </>}
        {lecturas.map((l) => <T key={l.cycle} t="tenue">{l.finished_at ? `Terminado el ${fecha(l.finished_at)}` : "Leído, sin fecha de fin"}</T>)}
      </Tarjeta>
      <Aviso>{error}</Aviso>
      <Tarjeta>
        <Fila><T t="fuerte" style={{ flex: 1 }}>Tu opinión</T><Boton tipo="enlace" onPress={() => setVentana("valorar")}>{libro.user_rating || libro.user_review ? "Editar" : "Añadir"}</Boton></Fila>
        <Estrellas valor={libro.user_rating === null ? null : Number(libro.user_rating)} s={24} />
        {libro.user_review ? <T t="lectura">{libro.user_review}</T> : <T t="tenue">Tus estrellas y tu opinión ayudan al Oráculo a conocerte.</T>}
      </Tarjeta>
      {Boolean(libro.description) && <Tarjeta><T t="fuerte">Sobre el libro</T><T t="lectura">{libro.description}</T></Tarjeta>}
      <Boton tipo="segundo" icono="pencil" onPress={() => router.push(`/editar/${libro.id}`)}>Editar datos del libro</Boton>
      <Boton tipo="peligro" icono="trash-outline" disabled={ocupado} onPress={() => void eliminar()}>Eliminar de mi biblioteca</Boton>
      {ventana === "avance" && <Avance libro={libro} onCerrar={() => setVentana(null)} onTerminado={() => setVentana("terminado")} />}
      {(ventana === "valorar" || ventana === "terminado") && <Valorar libro={libro} terminado={ventana === "terminado"} onCerrar={() => setVentana(null)} />}
      {ventana === "fecha" && (
        <Hoja titulo="¿Cuándo lo terminaste?" onCerrar={() => { if (!ocupado) setVentana(null); }}>
          <DateTimePicker value={dia} mode="date" display="spinner" locale="es" themeVariant="dark" maximumDate={new Date()} onChange={(_e, d) => { if (d) setDia(d); }} />
          <T t="tenue">Solo cuenta para tu racha si lo terminaste hoy.</T>
          <Boton ocupado={ocupado} onPress={() => void hacer(() => marcarLeido(libro, localDay(dia)), () => { vibrar("exito"); setVentana("terminado"); })}>{`Marcar como leído · ${dia.toLocaleDateString("es", { day: "numeric", month: "long" })}`}</Boton>
          <Aviso>{error}</Aviso>
        </Hoja>
      )}
    </Pantalla>
  );
}
