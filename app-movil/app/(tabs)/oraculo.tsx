import { useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { sameWork } from "@/compartido/sagas";
import type { RecommendationOption, RecommendationResult } from "@/compartido/types";
import { api } from "@/lib/api";
import { agregarDeseo, agregarLibro, cambiarEstado, useLibros, useRefrescar } from "@/lib/datos";
import { vibrar } from "@/lib/dispositivo";
import { useUsuario } from "@/lib/sesion";
import { mensaje } from "@/lib/textos";
import { Aviso, Boton, Campo, Cargando, Chip, Chips, Fila, Hoja, Koa, Pantalla, Portada, T, Tarjeta } from "@/ui/basicos";
import { useConIA } from "@/ui/ia";
import { C } from "@/ui/tema";

const MOMENTOS = ["Quiero desconectar", "Curiosidad despierta", "Estoy en bloqueo lector", "Una historia ligera", "Misterio e intriga"];
type Rumbo = "similar" | "different" | null;
export default function Oraculo() {
  const router = useRouter();
  const { id: usuario } = useUsuario();
  const { data: libros = [] } = useLibros();
  const refrescar = useRefrescar();
  const { pedir, hoja } = useConIA();
  const [texto, setTexto] = useState("");
  const [rumbo, setRumbo] = useState<Rumbo>(null);
  const [escribiendo, setEscribiendo] = useState(false);
  const [resultado, setResultado] = useState<RecommendationResult>();
  const [vistos, setVistos] = useState<string[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [guardando, setGuardando] = useState("");
  const [deseados, setDeseados] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const de = (o: RecommendationOption) => libros.find((b) => b.id === o.bookId) ?? o.external;

  async function preguntar(otra = false) {
    setEscribiendo(false); setOcupado(true); setError(""); setAviso("");
    const previos = otra ? [...vistos, ...(resultado?.options ?? []).flatMap((o) => { const b = de(o); return b ? [`${b.title} · ${b.author}`] : []; })].slice(-30) : [];
    setVistos(previos);
    try {
      const r = await api.recomendar({ userRequest: texto.trim(), exclude: previos, direction: rumbo });
      if (r.errorType) setError(mensaje(r.errorMessage || r.reasoning)); else { setResultado(r); setDeseados([]); vibrar("exito"); }
    } catch (e) { setError(mensaje(e)); } finally { setOcupado(false); }
  }
  async function elegir(o: RecommendationOption, deseo: boolean) {
    const x = o.external, b = de(o);
    if (!b) return;
    setGuardando(b.title); setError(""); setAviso("");
    try {
      if (deseo) {
        await agregarDeseo(usuario, { title: b.title, author: b.author, cover_url: b.cover_url, description: b.description });
        await refrescar("deseos");
        setDeseados((d) => [...d, b.title]);
        setAviso("Guardado en tu lista de deseos.");
        return;
      }
      const mio = libros.find((l) => l.id === o.bookId || (x && sameWork(l, { title: x.title, author: x.author, aliases: [x.original_title, ...(x.other_titles ?? [])] })));
      if (mio) { if (mio.status !== "READING") await cambiarEstado(mio, "READING"); }
      else if (x) await agregarLibro(usuario, { title: x.title, author: x.author, cover_url: x.cover_url ?? null, genre: x.genre ?? "Literatura", pages: x.pages ?? 0, moods: x.moods ?? [], description: x.description ?? "", series_name: x.series_name ?? null, series_index: x.series_index ?? null, status: "READING", started_reading_at: new Date().toISOString() });
      await refrescar("libros");
      vibrar("exito");
      router.navigate("/");
    } catch (e) { setError(mensaje(e)); } finally { setGuardando(""); }
  }
  async function reportar() {
    setError("");
    try {
      await api.sugerencia(`Reporte de una recomendación del Oráculo (app).\nPedido: ${texto.trim().slice(0, 1500)}\nRespuesta: ${(resultado?.options ?? []).map((o) => `${de(o)?.title}: ${o.reasoning}`).join("\n").slice(0, 2200)}`, "other");
      setAviso("Gracias. Revisaremos esta recomendación.");
    } catch (e) { setError(mensaje(e)); }
  }
  return (
    <Pantalla titulo="Oráculo">
      <Fila><Koa pose="bienvenida" s={84} /><T style={{ flex: 1 }}>Tres libros según cómo te sientes, lo que has leído y lo que te apetece hoy.</T></Fila>
      <Tarjeta>
        <Pressable accessibilityRole="button" accessibilityHint="Abre el espacio para escribir" onPress={() => setEscribiendo(true)} style={{ minHeight: 110, borderRadius: 14, borderWidth: 1, borderColor: C.borde, backgroundColor: C.fondo, padding: 14 }}>
          {texto.trim() ? <T t="lectura">{texto}</T> : <T t="lectura" style={{ color: C.tenue }}>¿Cómo te sientes? ¿Qué te pasó hoy? ¿Qué te gustaría leer? Escríbelo con tus palabras…</T>}
        </Pressable>
        {rumbo && <T t="tenue">Buscando {rumbo === "similar" ? "una sensación parecida a tus lecturas" : "algo diferente a tus lecturas"}</T>}
        <Boton icono="sparkles" disabled={ocupado || !texto.trim()} onPress={() => pedir(() => void preguntar())}>Preguntar a Koa</Boton>
      </Tarjeta>
      <Aviso>{error}</Aviso><Aviso tipo="bien">{aviso}</Aviso>
      {ocupado && <Cargando texto="Koa está buscando. Puede tardar un minuto." />}
      {!ocupado && resultado?.options.map((o, i) => {
        const b = de(o);
        if (!b) return null;
        return (
          <Tarjeta key={`${b.title}-${i}`}>
            <T t="ceja">{o.bookId ? "De tu estantería" : "Por descubrir"}</T>
            <Fila style={{ alignItems: "flex-start" }}><Portada libro={{ title: b.title, author: b.author, cover_url: b.cover_url ?? null }} ancho={78} /><View style={{ flex: 1, gap: 4 }}><T t="sub">{b.title}</T><T t="tenue">{b.author}</T>{o.external?.original_title && o.external.original_title.toLowerCase() !== b.title.toLowerCase() && <T t="tenue">Título original: {o.external.original_title}</T>}</View></Fila>
            <T t="lectura">{o.reasoning}</T>
            <Boton disabled={Boolean(guardando)} ocupado={guardando === b.title} onPress={() => void elegir(o, false)}>Elijo este · Empezar</Boton>
            {!o.bookId && <Boton tipo="segundo" icono="bookmark-outline" disabled={Boolean(guardando) || deseados.includes(b.title)} onPress={() => void elegir(o, true)}>{deseados.includes(b.title) ? "En tus deseos" : "Guardar en deseos"}</Boton>}
          </Tarjeta>
        );
      })}
      {!ocupado && Boolean(resultado?.options.length) && <>
        <Boton tipo="segundo" icono="refresh" onPress={() => pedir(() => void preguntar(true))}>Otras tres</Boton>
        <T t="tenue" style={{ textAlign: "center" }}>Recomendaciones creadas con inteligencia artificial: pueden equivocarse.</T>
        <Boton tipo="enlace" icono="flag-outline" onPress={() => void reportar()}>Reportar esta recomendación</Boton>
      </>}
      {escribiendo && (
        <Hoja titulo="Cuéntale a Koa tu momento" onCerrar={() => setEscribiendo(false)}>
          <Campo etiqueta="Cómo llegas hoy y qué te apetece leer" multiline autoFocus maxLength={1500} value={texto} onChangeText={setTexto} style={{ minHeight: 170 }} placeholder="Hoy ha sido un día largo y quiero una historia que…" />
          <T t="tenue">Si no sabes por dónde empezar:</T>
          <Chips>{MOMENTOS.map((m) => <Chip key={m} activo={texto.includes(m)} onPress={() => setTexto((t) => (t.includes(m) ? t : `${t.trim()}${t.trim() ? " " : ""}${m}. `).slice(0, 1500))}>{m}</Chip>)}</Chips>
          <T t="tenue">Comparado con tus últimas lecturas (opcional)</T>
          <Chips>{([["similar", "Una sensación parecida"], ["different", "Algo diferente"]] as const).map(([k, v]) => <Chip key={k} activo={rumbo === k} onPress={() => setRumbo(rumbo === k ? null : k)}>{v}</Chip>)}</Chips>
          <Boton icono="sparkles" disabled={!texto.trim()} onPress={() => { setEscribiendo(false); pedir(() => void preguntar()); }}>Preguntar a Koa</Boton>
        </Hoja>
      )}
      {hoja}
    </Pantalla>
  );
}
