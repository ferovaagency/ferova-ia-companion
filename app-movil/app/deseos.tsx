import { useState } from "react";
import { Linking, Share, View } from "react-native";
import { useRouter } from "expo-router";
import { SITIO } from "@/lib/config";
import { agregarLibro, rpc, useDeseos, useEnlace, usePerfil, useRefrescar, type Deseo, type EnlaceDeseos } from "@/lib/datos";
import { confirmar } from "@/lib/dispositivo";
import { useUsuario } from "@/lib/sesion";
import { supabase } from "@/lib/supabase";
import { mensaje } from "@/lib/textos";
import { Aviso, Boton, BotonIcono, Campo, Cargando, Casilla, Fila, Hoja, Pantalla, Portada, T, Tarjeta, Vacio } from "@/ui/basicos";
import { C } from "@/ui/tema";

export default function Deseos() {
  const router = useRouter();
  const { id: usuario } = useUsuario();
  const deseos = useDeseos(), enlace = useEnlace();
  const refrescar = useRefrescar();
  const [editar, setEditar] = useState(false);
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const quitar = async (d: Deseo) => { const { error } = await supabase.from("reader_wishes").delete().eq("id", d.id); if (error) throw error; };
  const hacer = async (id: string, fn: () => Promise<unknown>) => { setOcupado(id); setError(""); try { await fn(); await refrescar("deseos", "libros"); } catch (e) { setError(mensaje(e)); } finally { setOcupado(""); } };
  const url = enlace.data ? `${SITIO}/deseos/${enlace.data.token}` : "";
  return (
    <Pantalla arriba={false} refrescar={() => refrescar("deseos", "enlace")}>
      <Tarjeta>
        <T t="fuerte">Que te regalen libros</T>
        <T t="tenue">{url ? "Tu lista tiene un enlace activo. Quien lo abra la ve sin crear cuenta." : "Comparte tu lista con un enlace: tus allegados la ven sin crear cuenta."}</T>
        {url ? <>
          <Boton icono="share-outline" onPress={() => void Share.share({ message: `Esta es mi lista de deseos lectora 🎁📚 Por si buscas qué regalarme: ${url}` }).catch(() => undefined)}>Compartir mi lista</Boton>
          <Fila><Boton style={{ flex: 1 }} tipo="segundo" icono="eye-outline" onPress={() => void Linking.openURL(url)}>Ver</Boton><Boton style={{ flex: 1 }} tipo="segundo" icono="options-outline" onPress={() => setEditar(true)}>Opciones</Boton></Fila>
        </> : <Boton icono="link" disabled={enlace.data === undefined} onPress={() => setEditar(true)}>Crear mi enlace</Boton>}
      </Tarjeta>
      <Aviso>{error}</Aviso>
      {!deseos.data && (deseos.error ? <Aviso>{mensaje(deseos.error)}</Aviso> : <Cargando />)}
      {deseos.data?.length === 0 && <Vacio pose="bienvenida" titulo="Aún no hay deseos" texto="Guarda aquí los libros que te gustaría tener."><Boton onPress={() => router.push("/agregar")}>Añadir uno</Boton></Vacio>}
      {deseos.data?.map((d) => (
        <Tarjeta key={d.id}>
          <Fila><Portada libro={d} ancho={56} /><View style={{ flex: 1 }}><T t="fuerte">{d.title}</T><T t="tenue">{d.author}</T></View><BotonIcono n="trash-outline" c={C.tenue} etiqueta={`Quitar ${d.title} de deseos`} onPress={() => void confirmar(`¿Quitar «${d.title}»?`, "Sale de tu lista de deseos.", "Quitar", true).then((si) => { if (si) void hacer(d.id, () => quitar(d)); })} /></Fila>
          <Boton tipo="segundo" icono="checkmark" ocupado={ocupado === d.id} disabled={Boolean(ocupado)} onPress={() => void hacer(d.id, async () => { await agregarLibro(usuario, { title: d.title, author: d.author, cover_url: d.cover_url, description: d.description, status: "TBR" }); await quitar(d); })}>Ya lo tengo</Boton>
        </Tarjeta>
      ))}
      {editar && <Enlace enlace={enlace.data ?? null} onCerrar={() => setEditar(false)} />}
    </Pantalla>
  );
}
function Enlace({ enlace, onCerrar }: { enlace: EnlaceDeseos | null; onCerrar: () => void }) {
  const { data: perfil } = usePerfil();
  const refrescar = useRefrescar();
  const [nombre, setNombre] = useState(enlace?.name ?? perfil?.display_name ?? "");
  const [texto, setTexto] = useState(enlace?.message ?? "");
  const [leyendo, setLeyendo] = useState(enlace?.show_reading ?? false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const hacer = async (fn: () => Promise<unknown>) => { setOcupado(true); setError(""); try { await fn(); await refrescar("enlace"); onCerrar(); } catch (e) { setError(mensaje(e)); setOcupado(false); } };
  const guardar = (nuevo = false) => hacer(() => rpc("reader_wish_link_save", { p_name: nombre.trim(), p_message: texto.trim(), p_show_reading: leyendo, p_rotate: nuevo }));
  return (
    <Hoja titulo="Mi lista para regalar" onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <Campo etiqueta="Nombre que verán" maxLength={80} value={nombre} onChangeText={setNombre} />
      <Campo etiqueta="Mensaje (opcional)" multiline maxLength={400} value={texto} onChangeText={setTexto} placeholder="Se acerca mi cumpleaños…" />
      <Casilla valor={leyendo} onCambio={setLeyendo}>Mostrar también qué estoy leyendo y cuántos libros terminé este año</Casilla>
      <T t="tenue">Se verán tu nombre, tu mensaje y los títulos, autores y portadas de tu lista. Nunca tu correo, tus reseñas, tu cuaderno ni el resto de tu biblioteca.</T>
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={!nombre.trim()} onPress={() => void guardar()}>{enlace ? "Guardar cambios" : "Crear enlace"}</Boton>
      {enlace && <>
        <Boton tipo="segundo" disabled={ocupado} onPress={() => void confirmar("¿Cambiar el enlace?", "El actual dejará de funcionar y tendrás uno nuevo.", "Cambiar").then((si) => { if (si) void guardar(true); })}>Cambiar el enlace</Boton>
        <Boton tipo="peligro" disabled={ocupado} onPress={() => void confirmar("¿Dejar de compartir?", "Nadie podrá ver tu lista con este enlace.", "Apagar", true).then((si) => { if (si) void hacer(() => rpc("reader_wish_link_off")); })}>Dejar de compartir</Boton>
      </>}
    </Hoja>
  );
}
