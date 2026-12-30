import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { proximosAvisos } from "./textos";

const CLAVE = "koa-recordatorio";
export type Hora = { hora: number; minuto: number };
const FRASES = ["Unas páginas antes de que acabe el día.", "Tu historia te espera donde la dejaste.", "Diez minutos también cuentan.", "¿Un ratito entre páginas?"];

if (Platform.OS !== "web")
  Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true }) });

export async function leerRecordatorio(): Promise<Hora | null> {
  try { return JSON.parse((await AsyncStorage.getItem(CLAVE)) ?? "null"); } catch { return null; }
}
/**
 * Programa los próximos 14 días, uno por uno: así el de hoy se salta si ya leyó.
 * Se vuelve a programar al abrir la app y al guardar una lectura.
 */
export async function programar(leyoHoy: boolean) {
  if (Platform.OS === "web") return;
  const hora = await leerRecordatorio();
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!hora) return;
  for (const [i, date] of proximosAvisos(new Date(), hora.hora, hora.minuto, leyoHoy).entries())
    await Notifications.scheduleNotificationAsync({
      content: { title: "Lee con Koa", body: FRASES[i % FRASES.length], data: { url: "/" } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: "lectura" },
    });
}
/** Pide el permiso solo aquí, cuando la persona activa el recordatorio. */
export async function activarRecordatorio(hora: Hora, leyoHoy: boolean): Promise<boolean> {
  if (Platform.OS === "web") return false;
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("lectura", { name: "Recordatorio de lectura", importance: Notifications.AndroidImportance.DEFAULT });
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;
  await AsyncStorage.setItem(CLAVE, JSON.stringify(hora));
  await programar(leyoHoy);
  return true;
}
export async function apagarRecordatorio() {
  await AsyncStorage.removeItem(CLAVE);
  if (Platform.OS !== "web") await Notifications.cancelAllScheduledNotificationsAsync();
}
