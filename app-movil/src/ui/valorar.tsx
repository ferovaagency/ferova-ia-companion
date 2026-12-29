import { useState } from "react";
import type { Book } from "@/compartido/types";
import { editarLibro, useRefrescar } from "@/lib/datos";
import { vibrar } from "@/lib/dispositivo";
import { mensaje } from "@/lib/textos";
import { Aviso, Boton, Campo, Estrellas, Fila, Hoja, Koa, T } from "./basicos";

/** Estrellas y opinión. Se abre sola al terminar un libro; siempre se puede dejar para después. */
export function Valorar({ libro, terminado, onCerrar }: { libro: Book; terminado?: boolean; onCerrar: () => void }) {
  const refrescar = useRefrescar();
  const [estrellas, setEstrellas] = useState(libro.user_rating === null ? null : Number(libro.user_rating));
  const [opinion, setOpinion] = useState(libro.user_review ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  async function guardar() {
    setOcupado(true); setError("");
    try {
      const texto = opinion.trim();
      // Una reseña ya publicada sigue publicada; la app nunca publica. Sin texto deja de ser pública.
      await editarLibro(libro.id, { user_rating: estrellas, user_review: texto || null, ...(texto ? {} : { review_public: false }) });
      await refrescar("libros");
      vibrar("exito");
      onCerrar();
    } catch (e) { setError(mensaje(e)); setOcupado(false); }
  }
  return (
    <Hoja titulo={terminado ? "¡Terminaste tu libro!" : "Tu opinión"} onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <Fila><Koa pose="fiesta" s={72} /><T t="fuerte" style={{ flex: 1 }}>{libro.title}</T></Fila>
      <T>¿Cuánto te gustó?</T>
      <Estrellas valor={estrellas} onCambio={(v) => { vibrar(); setEstrellas(v); }} s={40} />
      <Campo etiqueta="Mi opinión" multiline maxLength={2000} value={opinion} onChangeText={setOpinion} placeholder="Qué te dejó, qué te sobró, a quién se lo recomendarías…"
        ayuda={libro.review_public ? "Tu reseña de este libro está publicada de forma anónima en la web: los cambios también se verán." : "Es privada. Ayuda al Oráculo a conocer tus gustos."} />
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={!terminado ? false : !estrellas && !opinion.trim()} onPress={() => void guardar()}>Guardar mi opinión</Boton>
      <Boton tipo="enlace" disabled={ocupado} onPress={onCerrar}>Ahora no</Boton>
    </Hoja>
  );
}
