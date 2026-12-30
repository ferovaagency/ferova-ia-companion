import { useQuery, useQueryClient } from "@tanstack/react-query";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useUsuario } from "./sesion";

export const TEXTO_IA = "Para recomendarte libros, enviamos lo que escribes y datos de tu lectura (libros, calificaciones, reseñas, sensaciones, preferencias, lista de deseos y sugerencias anteriores) a modelos de inteligencia artificial de Google, a través de Lovable. No enviamos tu correo. Puedes retirar este permiso en Ajustes.";

/** Permiso de IA: por cuenta y por teléfono. Sin él no se envía nada. */
export function usePermisoIA() {
  const { id } = useUsuario();
  const cache = useQueryClient();
  const clave = `koa-ia:${id}`;
  const { data } = useQuery({ queryKey: [id, "permiso-ia"], queryFn: async () => (await AsyncStorage.getItem(clave)) === "1", staleTime: Infinity });
  const cambiar = async (si: boolean) => {
    if (si) await AsyncStorage.setItem(clave, "1"); else await AsyncStorage.removeItem(clave);
    cache.setQueryData([id, "permiso-ia"], si);
  };
  return { permitido: data === true, cambiar };
}
