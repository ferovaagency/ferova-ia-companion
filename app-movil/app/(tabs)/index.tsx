import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import type { Book } from "@/compartido/types";
import { sesionesAbiertas, useCronometro, type Cronometro } from "@/lib/cronometro";
import { LECTURA, useLibros, useRacha, useRefrescar } from "@/lib/datos";
import { confirmar, vibrar } from "@/lib/dispositivo";
import { useUsuario } from "@/lib/sesion";
import { mensaje } from "@/lib/textos";
import { Avance } from "@/ui/avance";
import { Aviso, Barra, Boton, BotonIcono, Campo, Cargando, Casilla, Chip, Chips, Fila, Hoja, Icon, Koa, Pantalla, Portada, T, Tarjeta, Vacio } from "@/ui/basicos";
import { C, F } from "@/ui/tema";
import { Valorar } from "@/ui/valorar";

export default function Leer() {
  const router = useRouter();
  const usuario = useUsuario();
  const { data, error, refetch } = useLibros();
  const { racha } = useRacha();
  const { iniciar } = useLocalSearchParams<{ iniciar?: string }>();
  const abiertas = useQuery({ queryKey: [usuario.id, "abiertas"], queryFn: sesionesAbiertas, staleTime: 0 });
  const [elegido, setElegido] = useState<string | null>(null);
  const [valorar, setValorar] = useState<string | null>(null);
  const leyendo = (data ?? []).filter((b) => b.status === "READING");
  const libro = leyendo.find((b) => b.id === elegido) ?? leyendo.find((b) => b.id === abiertas.data?.[0]?.book_id) ?? leyendo[0];
  const terminado = data?.find((b) => b.id === valorar);
  const fuego = racha > 0 ? <Fila style={{ gap: 5 }}><Icon n="flame" c={C.acento} /><T t="fuerte" accessibilityLabel={`Racha de ${racha} ${racha === 1 ? "día" : "días"}`}>{racha}</T></Fila> : undefined;
  return (
    <Pantalla titulo="Leer ahora" derecha={fuego} refrescar={() => Promise.all([refetch(), abiertas.refetch()])}>
      {!data && (error ? <><Aviso>{mensaje(error)}</Aviso><Boton onPress={() => void refetch()}>Intentar de nuevo</Boton></> : <Cargando />)}
      {data && !libro && <Vacio pose="leer" titulo="¿Qué vas a leer?" texto="Empieza un libro de tu biblioteca o pídele ideas a Koa."><Boton onPress={() => router.navigate("/biblioteca")}>Ir a mi biblioteca</Boton><Boton tipo="segundo" icono="sparkles" onPress={() => router.navigate("/oraculo")}>Preguntar al Oráculo</Boton></Vacio>}
      {libro && leyendo.length > 1 && <Chips>{leyendo.map((b) => <Chip key={b.id} activo={b.id === libro.id} onPress={() => setElegido(b.id)}>{b.title.length > 28 ? `${b.title.slice(0, 27)}…` : b.title}</Chip>)}</Chips>}
      {libro && <Sesion key={`${libro.id}:${libro.reading_cycle}`} libro={libro} usuario={usuario.id} iniciar={iniciar} onTerminado={() => setValorar(libro.id)} onEmpezar={() => setElegido(libro.id)} />}
      {terminado && <Valorar libro={terminado} terminado onCerrar={() => setValorar(null)} />}
    </Pantalla>
  );
}

let atendido: string | undefined;
function Sesion({ libro, usuario, iniciar, onTerminado, onEmpezar }: { libro: Book; usuario: string; iniciar?: string; onTerminado: () => void; onEmpezar: () => void }) {
  const router = useRouter();
  const c = useCronometro(libro, usuario);
  const [ventana, setVentana] = useState<"cerrar" | "avance" | null>(null);
  const { listo, iniciar: empezar } = c;
  // Desde el acceso rápido del ícono: empieza solo, una vez por toque.
  useEffect(() => { if (iniciar && listo && atendido !== iniciar) { atendido = iniciar; empezar(); } }, [iniciar, listo, empezar]);
  const s = Math.floor(c.transcurrido / 1000), dos = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600), reloj = `${h ? `${h}:` : ""}${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`;
  const empezada = c.transcurrido > 0 || c.leyendo;
  return (
    <>
      <Tarjeta style={{ alignItems: "center", gap: 14, paddingVertical: 24 }}>
        <Portada libro={libro} ancho={112} />
        <View style={{ alignItems: "center", gap: 2 }}>
          <T t="sub" style={{ textAlign: "center" }} onPress={() => router.push(`/libro/${libro.id}`)}>{libro.title}</T>
          <T t="tenue" style={{ textAlign: "center" }}>{libro.author}</T>
        </View>
        <View style={{ alignSelf: "stretch", gap: 6 }}>
          {libro.pages > 0 && <Barra valor={libro.current_page} total={libro.pages} color={C.menta} etiqueta="Progreso del libro" />}
          <T t="tenue" style={{ textAlign: "center" }}>Página {libro.current_page}{libro.pages > 0 ? ` de ${libro.pages}` : ""}</T>
        </View>
        <T accessibilityRole="timer" accessibilityLabel={`${Math.floor(s / 60)} minutos`} maxFontSizeMultiplier={1.2} style={{ fontFamily: F.titulo, fontSize: 60, lineHeight: 70, fontVariant: ["tabular-nums"], color: c.leyendo ? C.principal : C.texto }}>{reloj}</T>
        <Boton style={{ alignSelf: "stretch", minHeight: 58 }} icono={c.leyendo ? "pause" : "play"} disabled={!c.listo} onPress={() => { vibrar(); if (c.leyendo) c.pausar(); else { onEmpezar(); c.iniciar(); } }}>{c.leyendo ? "Pausar" : empezada ? "Seguir leyendo" : "Empezar a leer"}</Boton>
        {empezada
          ? <Fila style={{ alignSelf: "stretch" }}>
              <Boton style={{ flex: 1 }} tipo="segundo" icono="checkmark" onPress={() => { c.pausar(); setVentana("cerrar"); }}>Terminar sesión</Boton>
              <BotonIcono n="trash-outline" etiqueta="Descartar esta sesión" c={C.tenue} onPress={() => void confirmar("¿Descartar esta sesión?", "El tiempo contado se borra. Tu página no cambia.", "Descartar", true).then((si) => { if (si) void c.descartar(); })} />
            </Fila>
          : <Boton style={{ alignSelf: "stretch" }} tipo="segundo" icono="create-outline" onPress={() => setVentana("avance")}>Solo anotar mi página</Boton>}
      </Tarjeta>
      {c.soloAqui && <Aviso tipo="info">Sin conexión con tu cuenta: tu tiempo sigue contando en este teléfono y se guardará solo.</Aviso>}
      {ventana === "cerrar" && <Cerrar libro={libro} c={c} onCerrar={() => setVentana(null)} onTerminado={onTerminado} />}
      {ventana === "avance" && <Avance libro={libro} onCerrar={() => setVentana(null)} onTerminado={onTerminado} />}
    </>
  );
}

/** Página, minutos y nota. Solo aquí queda registrada la lectura. */
function Cerrar({ libro, c, onCerrar, onTerminado }: { libro: Book; c: Cronometro; onCerrar: () => void; onTerminado: () => void }) {
  const refrescar = useRefrescar();
  const [minutos, setMinutos] = useState(String(Math.min(1440, Math.max(1, Math.ceil(c.transcurrido / 60000)))));
  const [pagina, setPagina] = useState(c.draft.page === String(c.draft.from) ? "" : c.draft.page);
  const [fin, setFin] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const enviando = useRef(false);
  const [error, setError] = useState("");
  const p = Number(pagina), m = Number(minutos);
  const vale = (fin || (Number.isInteger(p) && p > libro.current_page && (libro.pages <= 0 || p <= libro.pages))) && Number.isInteger(m) && m >= 1 && m <= 1440;
  const numero = (v: string) => v.replace(/\D/g, "");
  async function guardar() {
    if (enviando.current) return;
    enviando.current = true;
    setOcupado(true); setError("");
    try {
      await c.cerrar({ page: p, minutes: m, note: c.draft.note, finish: fin });
      vibrar("exito");
      await refrescar(...LECTURA, "abiertas");
      if (fin || (libro.pages > 0 && p >= libro.pages)) onTerminado();
      onCerrar();
    } catch (e) { setError(mensaje(e)); setOcupado(false); } finally { enviando.current = false; }
  }
  return (
    <Hoja titulo="Tu momento entre páginas" onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <Fila><Koa pose="calma" s={64} /><T t="tenue" style={{ flex: 1 }}>Ibas en la página {libro.current_page}{libro.pages > 0 ? ` de ${libro.pages}` : ""}. ¿Olvidaste pausar? Corrige los minutos.</T></Fila>
      {c.desfasado && <><Aviso tipo="info">El progreso cambió desde que empezaste.</Aviso><Boton tipo="segundo" onPress={c.usarPaginaActual}>{`Usar la página actual (${libro.current_page})`}</Boton></>}
      <Fila style={{ alignItems: "flex-start" }}>
        <Campo etiqueta="Página alcanzada" keyboardType="number-pad" maxLength={5} editable={!fin} value={pagina} onChangeText={(v) => { setPagina(numero(v)); c.editar({ page: numero(v) }); }} />
        <Campo etiqueta="Minutos leídos" keyboardType="number-pad" maxLength={4} value={minutos} onChangeText={(v) => setMinutos(numero(v))} />
      </Fila>
      <Casilla valor={fin} onCambio={setFin}>Terminé este libro</Casilla>
      <Campo etiqueta="¿Con qué pensamiento cierras el libro?" multiline maxLength={2000} value={c.draft.note} onChangeText={(note) => c.editar({ note })} />
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={!vale || c.desfasado} onPress={() => void guardar()}>Guardar sesión</Boton>
    </Hoja>
  );
}
