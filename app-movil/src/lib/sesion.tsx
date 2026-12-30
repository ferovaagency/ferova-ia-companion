import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { borrarDatosLocales } from "./almacen";
import { apagarRecordatorio } from "./recordatorio";
import { supabase, usuarioGuardado } from "./supabase";

type Sesion = { lista: boolean; usuario: User | null; salir: () => Promise<void> };
const Contexto = createContext<Sesion>({ lista: false, usuario: null, salir: async () => {} });
export const useSesion = () => useContext(Contexto);
/** Dentro de las pantallas privadas siempre hay una persona. */
export function useUsuario(): User {
  const { usuario } = useSesion();
  if (!usuario) throw new Error("Vuelve a iniciar sesión.");
  return usuario;
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const cache = useQueryClient();
  const [usuario, setUsuario] = useState<User | null>(null);
  const [lista, setLista] = useState(false);
  const actual = useRef<string | null>(null);
  useEffect(() => {
    let vivo = true;
    const poner = (nuevo: User | null) => {
      const id = nuevo?.id ?? null;
      if (actual.current && actual.current !== id) {
        // Nada de una cuenta queda a la vista de la siguiente.
        cache.clear();
        void borrarDatosLocales();
        void apagarRecordatorio();
      }
      if (id && actual.current !== id) setTimeout(() => void api.prepararCuenta().catch(() => undefined), 0);
      actual.current = id;
      setUsuario(nuevo);
      setLista(true);
    };
    // Se abre con lo guardado: sin conexión también se ve la biblioteca y sigue el cronómetro.
    let avisado = false;
    void usuarioGuardado().then((u) => { if (vivo && !avisado && u) poner(u); });
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      avisado = true;
      if (sesion || evento !== "INITIAL_SESSION") return poner(sesion?.user ?? null);
      // Sin sesión al empezar: puede ser que venció y no hubo red para renovarla.
      void usuarioGuardado().then((u) => { if (vivo) poner(u); });
    });
    return () => { vivo = false; data.subscription.unsubscribe(); };
  }, [cache]);
  const salir = async () => {
    // Solo cierra este teléfono. Sin conexión también se sale.
    await supabase.auth.signOut({ scope: "local" });
  };
  return <Contexto.Provider value={{ lista, usuario, salir }}>{children}</Contexto.Provider>;
}
