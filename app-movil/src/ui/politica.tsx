import { Linking, View } from "react-native";
import { SITIO } from "@/lib/config";
import { Casilla, T } from "./basicos";
import { C } from "./tema";

export function CasillasPolitica({ politica, contacto, setPolitica, setContacto }: { politica: boolean; contacto: boolean; setPolitica: (v: boolean) => void; setContacto: (v: boolean) => void }) {
  return (
    <View>
      <Casilla valor={politica} onCambio={setPolitica}>He leído y acepto la Política de tratamiento de datos. (Obligatorio)</Casilla>
      <T accessibilityRole="link" onPress={() => void Linking.openURL(`${SITIO}/privacidad`)} style={{ color: C.principal, marginLeft: 36, paddingVertical: 10, fontSize: 15, textDecorationLine: "underline" }}>Leer la política</T>
      <Casilla valor={contacto} onCambio={setContacto}>Acepto que Lee con Koa me contacte por correo con novedades, retos y recomendaciones. Puedo retirarlo en Ajustes.</Casilla>
    </View>
  );
}
