import { useState } from "react";
import { TEXTO_IA, usePermisoIA } from "@/lib/ia";
import { Boton, Hoja, T } from "./basicos";

/** `pedir(accion)` ejecuta la acción si ya hay permiso; si no, primero lo pregunta. */
export function useConIA() {
  const { permitido, cambiar } = usePermisoIA();
  const [pendiente, setPendiente] = useState<(() => void) | null>(null);
  const pedir = (accion: () => void) => { if (permitido) accion(); else setPendiente(() => accion); };
  const hoja = pendiente && (
    <Hoja titulo="Recomendaciones con inteligencia artificial" onCerrar={() => setPendiente(null)}>
      <T>{TEXTO_IA}</T>
      <Boton onPress={() => { const a = pendiente; void cambiar(true).then(() => { setPendiente(null); a(); }); }}>Permitir y continuar</Boton>
      <Boton tipo="segundo" onPress={() => setPendiente(null)}>No permitir</Boton>
    </Hoja>
  );
  return { pedir, hoja };
}
