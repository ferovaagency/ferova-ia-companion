import { useState } from "react";
import type { Book } from "@/compartido/types";
import { localDay } from "@/compartido/reading";
import { LECTURA, rpc, useRefrescar, zona } from "@/lib/datos";
import { vibrar } from "@/lib/dispositivo";
import { mensaje } from "@/lib/textos";
import { Aviso, Boton, Campo, Hoja, T } from "./basicos";

/** Anotar la página sin cronómetro. */
export function Avance({ libro, onCerrar, onTerminado }: { libro: Book; onCerrar: () => void; onTerminado: () => void }) {
  const refrescar = useRefrescar();
  const [pagina, setPagina] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const n = Number(pagina);
  const valida = Number.isInteger(n) && n > libro.current_page && (libro.pages <= 0 || n <= libro.pages);
  async function guardar() {
    setOcupado(true); setError("");
    try {
      await rpc("record_reading", { p_book: libro.id, p_cycle: libro.reading_cycle, p_from: libro.current_page, p_to: n, p_day: localDay(), p_zone: zona(), p_minutes: null, p_note: "" });
      await refrescar(...LECTURA);
      vibrar("exito");
      if (libro.pages > 0 && n >= libro.pages) onTerminado(); else onCerrar();
    } catch (e) { setError(mensaje(e)); setOcupado(false); }
  }
  return (
    <Hoja titulo="¿En qué página vas?" onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <T t="tenue">{libro.title} · Ibas en la {libro.current_page}{libro.pages > 0 ? ` de ${libro.pages}` : ""}.</T>
      <Campo etiqueta="Página alcanzada" keyboardType="number-pad" maxLength={5} autoFocus value={pagina} onChangeText={(v) => setPagina(v.replace(/\D/g, ""))} />
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={!valida} onPress={() => void guardar()}>Guardar avance</Boton>
    </Hoja>
  );
}
