import { useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Book } from "@/compartido/types";
import { editarLibro, useLibros, useRefrescar } from "@/lib/datos";
import { mensaje } from "@/lib/textos";
import { Aviso, Boton, Campo, Cargando, Fila, Pantalla } from "@/ui/basicos";

export default function Editar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useLibros();
  const libro = data?.find((b) => b.id === id);
  return libro ? <Formulario libro={libro} /> : <Pantalla arriba={false}><Cargando /></Pantalla>;
}
function Formulario({ libro }: { libro: Book }) {
  const router = useRouter();
  const refrescar = useRefrescar();
  const [f, setF] = useState({ title: libro.title, author: libro.author, genre: libro.genre, pages: String(libro.pages || ""), series: libro.series_name ?? "", tomo: libro.series_index ? String(libro.series_index) : "", description: libro.description ?? "" });
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const pon = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const tomo = Number(f.tomo.replace(",", "."));
  return (
    <Pantalla arriba={false}>
      <Campo etiqueta="Título" value={f.title} onChangeText={pon("title")} maxLength={300} />
      <Campo etiqueta="Autor" value={f.author} onChangeText={pon("author")} maxLength={200} />
      <Campo etiqueta="Género" value={f.genre} onChangeText={pon("genre")} maxLength={100} />
      <Campo etiqueta="Páginas de tu edición" keyboardType="number-pad" maxLength={5} value={f.pages} onChangeText={(v) => pon("pages")(v.replace(/\D/g, ""))} />
      <Fila style={{ alignItems: "flex-start" }}><Campo etiqueta="Saga" value={f.series} onChangeText={pon("series")} maxLength={160} /><Campo etiqueta="Tomo" keyboardType="decimal-pad" maxLength={5} value={f.tomo} onChangeText={(v) => pon("tomo")(v.replace(/[^\d.,]/g, ""))} /></Fila>
      <Campo etiqueta="Descripción" multiline value={f.description} onChangeText={pon("description")} maxLength={4000} />
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={!f.title.trim() || (Boolean(f.tomo) && !Number.isFinite(tomo))} onPress={async () => {
        setOcupado(true); setError("");
        try {
          await editarLibro(libro.id, { title: f.title.trim(), author: f.author.trim() || "Autor desconocido", genre: f.genre.trim() || "General", pages: Number(f.pages) || 0, series_name: f.series.trim() || null, series_index: f.tomo ? tomo : null, description: f.description.trim() });
          await refrescar("libros");
          router.back();
        } catch (e) { setError(mensaje(e)); setOcupado(false); }
      }}>Guardar cambios</Boton>
    </Pantalla>
  );
}
