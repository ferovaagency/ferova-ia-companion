import { useState } from "react";
import { finishedInYear, suggestGoal } from "@/compartido/reading-goal";
import { rpc, useMetas, useRefrescar, useTerminados } from "@/lib/datos";
import { libros, mensaje } from "@/lib/textos";
import { Aviso, Boton, Campo, Chip, Chips, Fila, Hoja, Koa, T } from "./basicos";

/** Elegir la meta de un año, con una propuesta según el anterior. */
export function Meta({ ano, onCerrar }: { ano: number; onCerrar: () => void }) {
  const { data: metas = [] } = useMetas();
  const { data: terminados } = useTerminados();
  const refrescar = useRefrescar();
  const actual = metas.find((m) => m.year === ano)?.goal ?? null;
  const anterior = metas.find((m) => m.year === ano - 1)?.goal ?? null;
  const leidos = terminados ? finishedInYear(terminados, ano - 1) : 0;
  const sugerida = suggestGoal(leidos, anterior);
  const [texto, setTexto] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const valor = texto === null ? actual ?? sugerida : Number(texto);
  const opciones = [...new Set([Math.max(1, Math.round(sugerida * 0.75)), sugerida, Math.min(999, Math.round(sugerida * 1.25))])];
  return (
    <Hoja titulo={`Tu meta de lectura para ${ano}`} onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <Fila><Koa pose="fiesta" s={76} /><T style={{ flex: 1 }}>{leidos ? `En ${ano - 1} terminaste ${libros(leidos)}${anterior !== null ? ` y tu meta era ${anterior}` : ""}. ${anterior !== null && leidos >= anterior ? "¡Lo lograste!" : "Cada página cuenta."}` : "Un año de historias por delante."}</T></Fila>
      <T>Te propongo {libros(sugerida)} para {ano}. Puedes cambiarla cuando quieras.</T>
      <Chips>{opciones.map((n) => <Chip key={n} activo={valor === n} onPress={() => setTexto(String(n))}>{libros(n)}</Chip>)}</Chips>
      <Campo etiqueta="Otra cantidad" keyboardType="number-pad" maxLength={3} value={texto ?? String(valor)} onChangeText={(v) => setTexto(v.replace(/\D/g, ""))} />
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={!Number.isInteger(valor) || valor < 1 || valor > 999} onPress={async () => {
        setOcupado(true); setError("");
        try { await rpc("set_reading_goal", { p_year: ano, p_goal: valor }); await refrescar("metas"); onCerrar(); }
        catch (e) { setError(mensaje(e)); setOcupado(false); }
      }}>{`Guardar mi meta ${ano}`}</Boton>
      <Boton tipo="enlace" disabled={ocupado} onPress={onCerrar}>Ahora no</Boton>
    </Hoja>
  );
}
