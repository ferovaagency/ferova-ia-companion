import { useEffect, useState } from "react";
import { Linking, Platform, View } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import Constants from "expo-constants";
import { api } from "@/lib/api";
import { SITIO } from "@/lib/config";
import { usePerfil, useRacha, useRefrescar } from "@/lib/datos";
import { confirmar } from "@/lib/dispositivo";
import { TEXTO_IA, usePermisoIA } from "@/lib/ia";
import { activarRecordatorio, apagarRecordatorio, leerRecordatorio, type Hora } from "@/lib/recordatorio";
import { useSesion, useUsuario } from "@/lib/sesion";
import { supabase } from "@/lib/supabase";
import { mensaje, mensajeAcceso } from "@/lib/textos";
import { Aviso, Boton, Campo, Casilla, Hoja, Pantalla, T, Tarjeta } from "@/ui/basicos";

export default function Ajustes() {
  const usuario = useUsuario();
  const { salir } = useSesion();
  const { data: perfil } = usePerfil();
  const refrescar = useRefrescar();
  const ia = usePermisoIA();
  const [ventana, setVentana] = useState<"clave" | "sugerencia" | "eliminar" | null>(null);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const abrir = (ruta: string) => void Linking.openURL(`${SITIO}${ruta}`);
  return (
    <Pantalla arriba={false}>
      <Aviso>{error}</Aviso><Aviso tipo="bien">{aviso}</Aviso>
      <Recordatorio />
      <Tarjeta>
        <T t="fuerte">Privacidad</T>
        <Casilla valor={ia.permitido} onCambio={(v) => void ia.cambiar(v)}><View style={{ gap: 4 }}><T style={{ fontSize: 15 }}>Permitir recomendaciones con inteligencia artificial</T><T t="tenue">{TEXTO_IA}</T></View></Casilla>
        {perfil && <Casilla valor={perfil.contact_consent} onCambio={async (v) => {
          setError("");
          const { error } = await supabase.from("profiles").update({ contact_consent: v }).eq("id", perfil.id);
          if (error) setError(mensaje(error)); else await refrescar("perfil");
        }}>Quiero que Lee con Koa me contacte por correo con novedades, retos y recomendaciones.</Casilla>}
        <Boton tipo="enlace" onPress={() => abrir("/privacidad")}>Política de tratamiento de datos</Boton>
      </Tarjeta>
      <Tarjeta>
        <T t="fuerte">Tu cuenta</T><T t="tenue">{usuario.email}</T>
        <Boton tipo="segundo" onPress={() => setVentana("clave")}>Crear o cambiar mi contraseña</Boton>
        <Boton tipo="segundo" onPress={() => setVentana("sugerencia")}>Enviar una sugerencia o un problema</Boton>
        <Boton tipo="segundo" icono="log-out-outline" onPress={() => void confirmar("¿Cerrar sesión?", "Se borran de este teléfono los datos guardados. Tu cuenta no cambia. Si estabas sin conexión, espera a recuperarla para no perder el tiempo sin guardar.", "Cerrar sesión").then((si) => { if (si) void salir(); })}>Cerrar sesión</Boton>
        <Boton tipo="peligro" onPress={() => setVentana("eliminar")}>Eliminar mi cuenta</Boton>
      </Tarjeta>
      <T t="tenue" style={{ textAlign: "center" }}>Lee con Koa {Constants.expoConfig?.version ?? ""}</T>
      {ventana === "clave" && <Clave onCerrar={(bien) => { setVentana(null); if (bien) setAviso("Contraseña guardada."); }} />}
      {ventana === "sugerencia" && <Sugerencia onCerrar={(bien) => { setVentana(null); if (bien) setAviso("Gracias. Recibimos tu mensaje."); }} />}
      {ventana === "eliminar" && <Eliminar onCerrar={() => setVentana(null)} />}
    </Pantalla>
  );
}
function Recordatorio() {
  const { leyoHoy } = useRacha();
  const [hora, setHora] = useState<Hora | null>(null);
  const [elegir, setElegir] = useState(false);
  const [aviso, setAviso] = useState("");
  useEffect(() => { void leerRecordatorio().then(setHora); }, []);
  const fecha = new Date(); fecha.setHours(hora?.hora ?? 20, hora?.minuto ?? 30, 0, 0);
  const poner = async (h: Hora) => {
    setAviso("");
    if (await activarRecordatorio(h, leyoHoy).catch(() => false)) setHora(h);
    else setAviso("Las notificaciones están desactivadas para esta app. Puedes activarlas en los ajustes del teléfono.");
  };
  return (
    <Tarjeta>
      <Casilla valor={Boolean(hora)} onCambio={(v) => { if (v) void poner({ hora: 20, minuto: 30 }); else void apagarRecordatorio().then(() => setHora(null)); }}><View><T t="fuerte">Recordarme leer cada día</T><T t="tenue">No avisa si ya registraste lectura hoy en este teléfono.</T></View></Casilla>
      {hora && Platform.OS === "android" && <Boton tipo="segundo" icono="time-outline" onPress={() => setElegir(true)}>{`A las ${fecha.toLocaleTimeString("es", { hour: "numeric", minute: "2-digit" })}`}</Boton>}
      {hora && (Platform.OS === "ios" || elegir) && <DateTimePicker mode="time" value={fecha} themeVariant="dark" locale="es" onChange={(ev, d) => { setElegir(false); if (d && ev.type !== "dismissed") void poner({ hora: d.getHours(), minuto: d.getMinutes() }); }} />}
      <Aviso tipo="info">{aviso}</Aviso>
      {Boolean(aviso) && <Boton tipo="enlace" onPress={() => void Linking.openSettings()}>Abrir ajustes del teléfono</Boton>}
    </Tarjeta>
  );
}
function Clave({ onCerrar }: { onCerrar: (bien?: boolean) => void }) {
  const [a, setA] = useState(""), [b, setB] = useState(""), [ocupado, setOcupado] = useState(false), [error, setError] = useState("");
  return (
    <Hoja titulo="Elige tu contraseña" onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <Campo etiqueta="Contraseña nueva" secureTextEntry autoCapitalize="none" autoComplete="new-password" value={a} onChangeText={setA} ayuda="Mínimo 8 caracteres." />
      <Campo etiqueta="Repítela" secureTextEntry autoCapitalize="none" autoComplete="new-password" value={b} onChangeText={setB} />
      <Aviso>{error || (b && a !== b ? "Las dos contraseñas no coinciden." : "")}</Aviso>
      <Boton ocupado={ocupado} disabled={a.length < 8 || a !== b} onPress={async () => {
        setOcupado(true); setError("");
        const { error } = await supabase.auth.updateUser({ password: a });
        if (!error) return onCerrar(true);
        setError(/different from the old/i.test(error.message) ? "Elige una contraseña distinta a la anterior." : mensajeAcceso(error)); setOcupado(false);
      }}>Guardar contraseña</Boton>
    </Hoja>
  );
}
function Sugerencia({ onCerrar }: { onCerrar: (bien?: boolean) => void }) {
  const [texto, setTexto] = useState(""), [ocupado, setOcupado] = useState(false), [error, setError] = useState("");
  return (
    <Hoja titulo="Cuéntanos" onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <Campo etiqueta="Tu mensaje" multiline autoFocus maxLength={4000} value={texto} onChangeText={setTexto} />
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={texto.trim().length < 5} onPress={async () => { setOcupado(true); setError(""); try { await api.sugerencia(texto.trim()); onCerrar(true); } catch (e) { setError(mensaje(e)); setOcupado(false); } }}>Enviar</Boton>
    </Hoja>
  );
}
function Eliminar({ onCerrar }: { onCerrar: () => void }) {
  const { salir } = useSesion();
  const [texto, setTexto] = useState(""), [ocupado, setOcupado] = useState(false), [error, setError] = useState("");
  return (
    <Hoja titulo="Eliminar mi cuenta" onCerrar={() => { if (!ocupado) onCerrar(); }}>
      <T>Se borran para siempre tu biblioteca, tu historial, tus notas, tus metas y tu perfil, aquí y en la web. No se puede deshacer.</T>
      <Campo etiqueta="Escribe ELIMINAR para confirmar" autoCapitalize="characters" autoCorrect={false} value={texto} onChangeText={setTexto} />
      <Aviso>{error}</Aviso>
      <Boton tipo="peligro" ocupado={ocupado} disabled={texto.trim() !== "ELIMINAR"} onPress={async () => { setOcupado(true); setError(""); try { await api.eliminarCuenta(); await salir(); } catch (e) { setError(mensaje(e)); setOcupado(false); } }}>Eliminar para siempre</Boton>
    </Hoja>
  );
}
