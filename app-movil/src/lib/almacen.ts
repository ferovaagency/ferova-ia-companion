import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// El almacén seguro admite unos 2 KB por entrada y la sesión ocupa más: se guarda por partes.
const PARTE = 1800;
const nombre = (k: string) => k.replace(/[^\w.-]/g, "_");
const opciones = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };

async function borrar(k: string) {
  const n = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0;
  await SecureStore.deleteItemAsync(`${k}.n`);
  for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
}
// iOS conserva el llavero al desinstalar: en una instalación nueva se empieza sin sesión.
let limpio: Promise<void> | undefined;
const estreno = (k: string) => (limpio ??= (async () => {
  if (await AsyncStorage.getItem("koa-instalada")) return;
  await borrar(k);
  await AsyncStorage.setItem("koa-instalada", "1");
})());

const seguro = {
  async getItem(key: string) {
    const k = nombre(key);
    if (k.endsWith("auth-token")) await estreno(k);
    const n = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0;
    if (!n) return null;
    const partes = await Promise.all(Array.from({ length: n }, (_, i) => SecureStore.getItemAsync(`${k}.${i}`)));
    if (partes.some((p) => p === null)) return null;
    try { return decodeURIComponent(partes.join("")); } catch { return null; }
  },
  async setItem(key: string, value: string) {
    const k = nombre(key), texto = encodeURIComponent(value);
    const n = Math.ceil(texto.length / PARTE);
    const antes = Number(await SecureStore.getItemAsync(`${k}.n`)) || 0;
    for (let i = 0; i < n; i++) await SecureStore.setItemAsync(`${k}.${i}`, texto.slice(i * PARTE, (i + 1) * PARTE), opciones);
    await SecureStore.setItemAsync(`${k}.n`, String(n), opciones);
    for (let i = n; i < antes; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
  },
  removeItem: (key: string) => borrar(nombre(key)),
};
export const almacenSesion = Platform.OS === "web" ? AsyncStorage : seguro;

/** Borra del teléfono todo lo de la cuenta (biblioteca guardada, cronómetros y permisos). */
export async function borrarDatosLocales() {
  const claves = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith("koa-") && k !== "koa-instalada");
  await AsyncStorage.multiRemove(claves);
}
