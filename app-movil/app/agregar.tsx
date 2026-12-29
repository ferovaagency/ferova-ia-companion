import { useRef, useState } from "react";
import { Linking, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import { isbn13 } from "@/compartido/reading";
import type { Book } from "@/compartido/types";
import { api } from "@/lib/api";
import { agregarDeseo, agregarLibro, useLibros, useRefrescar } from "@/lib/datos";
import { vibrar } from "@/lib/dispositivo";
import { useUsuario } from "@/lib/sesion";
import { mensaje } from "@/lib/textos";
import { Aviso, Boton, Campo, Chip, Chips, Fila, Pantalla, Portada, T, Tarjeta } from "@/ui/basicos";
import { useConIA } from "@/ui/ia";

type Ficha = Partial<Book> & { title: string; author: string };
const vacia: Ficha = { title: "", author: "" };
export default function Agregar() {
  const router = useRouter();
  const { id: usuario } = useUsuario();
  const { data: libros = [] } = useLibros();
  const refrescar = useRefrescar();
  const { pedir, hoja } = useConIA();
  const [permiso, pedirPermiso] = useCameraPermissions();
  const [camara, setCamara] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [ficha, setFicha] = useState<Ficha>(vacia);
  const [estado, setEstado] = useState<"TBR" | "READING">("TBR");
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const leido = useRef("");
  const hacer = async (cual: string, fn: () => Promise<void>) => { setOcupado(cual); setError(""); setAviso(""); try { await fn(); } catch (e) { setError(mensaje(e)); } finally { setOcupado(""); } };
  const consultar = (crudo: string) => {
    const isbn = isbn13(crudo);
    if (!isbn) { setError("Ese código no es un ISBN. Es el número de 10 o 13 cifras junto al código de barras."); return; }
    setCodigo(isbn);
    const mio = libros.find((b) => b.isbn === isbn);
    if (mio) { setAviso(`Ya tienes esta edición: ${mio.title}.`); return; }
    void hacer("isbn", async () => {
      const { edition: e, unavailable } = await api.isbn(isbn);
      if (!e) { setFicha({ ...vacia, isbn }); setAviso(unavailable ? "Los catálogos no respondieron. Escribe el título y guárdalo." : "No encontramos esta edición. Escribe el título y guárdalo."); return; }
      setFicha({ title: e.title, author: e.authors?.map((a) => a.name).join(", ") ?? "", pages: e.number_of_pages ?? 0, cover_url: e.cover?.medium ?? null, isbn });
      vibrar("exito");
    });
  };
  const abrir = async () => {
    setError("");
    const p = permiso?.granted ? permiso : await pedirPermiso();
    if (p.granted) { leido.current = ""; setCamara(true); }
    else if (!p.canAskAgain) { setAviso("La cámara está desactivada para esta app. Puedes escribir el ISBN o activarla en los ajustes del teléfono."); void Linking.openSettings().catch(() => undefined); }
    else setAviso("Sin cámara también puedes: escribe el ISBN o el título.");
  };
  const completar = () => pedir(() => void hacer("ia", async () => {
    const d = await api.completarLibro(ficha.title.trim(), ficha.author.trim());
    setFicha({ ...ficha, ...d, series_name: d.series_name ?? null, series_index: d.series_index ?? null, cover_url: ficha.cover_url ?? d.cover_url ?? null, pages: ficha.pages || d.pages });
    setAviso("Revisa los datos antes de guardar.");
  }));
  const guardar = () => void hacer("guardar", async () => {
    const b = await agregarLibro(usuario, { ...ficha, title: ficha.title.trim(), author: ficha.author.trim() || "Autor desconocido", status: estado, ...(estado === "READING" ? { started_reading_at: new Date().toISOString() } : {}) });
    await refrescar("libros");
    vibrar("exito");
    router.replace(`/libro/${b.id}`);
  });
  const listo = Boolean(ficha.title.trim());
  return (
    <Pantalla arriba={false}>
      <Tarjeta>
        <T t="fuerte">Con el código de barras</T>
        {camara
          ? <View style={{ gap: 10 }}><CameraView style={{ height: 240, borderRadius: 16, overflow: "hidden" }} facing="back" barcodeScannerSettings={{ barcodeTypes: ["ean13"] }} onBarcodeScanned={({ data }) => { if (leido.current === data || !/^97[89]/.test(data)) return; leido.current = data; setCamara(false); vibrar(); consultar(data); }} /><T t="tenue">Apunta al código que empieza por 978 o 979.</T><Boton tipo="segundo" onPress={() => setCamara(false)}>Cerrar cámara</Boton></View>
          : <Boton icono="barcode-outline" ocupado={ocupado === "isbn"} onPress={() => void abrir()}>Escanear</Boton>}
        <Fila style={{ alignItems: "flex-end" }}><Campo etiqueta="O escribe el ISBN" value={codigo} onChangeText={setCodigo} keyboardType="numbers-and-punctuation" autoCorrect={false} maxLength={20} /><Boton tipo="segundo" disabled={!codigo || Boolean(ocupado)} onPress={() => consultar(codigo)}>Buscar</Boton></Fila>
      </Tarjeta>
      <Tarjeta>
        <Fila>{ficha.cover_url ? <Portada libro={{ title: ficha.title, author: ficha.author, cover_url: ficha.cover_url }} ancho={70} /> : null}<T t="fuerte" style={{ flex: 1 }}>Los datos del libro</T></Fila>
        <Campo etiqueta="Título" value={ficha.title} onChangeText={(title) => setFicha({ ...ficha, title })} maxLength={300} />
        <Campo etiqueta="Autor" value={ficha.author} onChangeText={(author) => setFicha({ ...ficha, author })} maxLength={200} />
        <Campo etiqueta="Páginas" keyboardType="number-pad" maxLength={5} value={ficha.pages ? String(ficha.pages) : ""} onChangeText={(v) => setFicha({ ...ficha, pages: Number(v.replace(/\D/g, "")) || 0 })} />
        <Boton tipo="segundo" icono="sparkles" ocupado={ocupado === "ia"} disabled={!listo || Boolean(ocupado)} onPress={completar}>Completar datos con IA</Boton>
        <Chips><Chip activo={estado === "TBR"} onPress={() => setEstado("TBR")}>Por leer</Chip><Chip activo={estado === "READING"} onPress={() => setEstado("READING")}>Lo estoy leyendo</Chip></Chips>
      </Tarjeta>
      <Aviso>{error}</Aviso><Aviso tipo="info">{aviso}</Aviso>
      <Boton ocupado={ocupado === "guardar"} disabled={!listo || Boolean(ocupado)} onPress={guardar}>Guardar en mi biblioteca</Boton>
      <Boton tipo="segundo" icono="bookmark-outline" disabled={!listo || Boolean(ocupado)} onPress={() => void hacer("deseo", async () => { await agregarDeseo(usuario, { title: ficha.title.trim(), author: ficha.author.trim() || "Autor desconocido", cover_url: ficha.cover_url, description: ficha.description }); await refrescar("deseos"); router.replace("/deseos"); })}>Guardar en deseos</Boton>
      {hoja}
    </Pantalla>
  );
}
