import { Alert, Platform } from "react-native";
import * as Haptics from "expo-haptics";

export function vibrar(tipo: "toque" | "exito" = "toque") {
  if (Platform.OS === "web") return;
  void (tipo === "exito" ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)).catch(() => undefined);
}
export function confirmar(titulo: string, detalle: string, accion: string, peligro = false): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(globalThis.confirm?.(`${titulo}\n${detalle}`) ?? false);
  return new Promise((ok) => Alert.alert(titulo, detalle, [
    { text: "Cancelar", style: "cancel", onPress: () => ok(false) },
    { text: accion, style: peligro ? "destructive" : "default", onPress: () => ok(true) },
  ], { cancelable: true, onDismiss: () => ok(false) }));
}
