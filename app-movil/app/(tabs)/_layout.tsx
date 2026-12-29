import { useEffect, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as QuickActions from "expo-quick-actions";
import { useRouter } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { shouldAskGoal } from "@/compartido/reading-goal";
import { VERSION_POLITICA } from "@/lib/config";
import { useMetas, usePerfil, useRacha, useRefrescar } from "@/lib/datos";
import { programar } from "@/lib/recordatorio";
import { useSesion, useUsuario } from "@/lib/sesion";
import { supabase } from "@/lib/supabase";
import { faltaPolitica, mensaje } from "@/lib/textos";
import { Aviso, Boton, Hoja, Icon, T, type Icono } from "@/ui/basicos";
import { Meta } from "@/ui/meta";
import { CasillasPolitica } from "@/ui/politica";
import { C, F } from "@/ui/tema";

const PESTANAS: [string, string, Icono][] = [["index", "Leer", "timer"], ["biblioteca", "Biblioteca", "library"], ["oraculo", "Oráculo", "sparkles"], ["sagas", "Sagas", "layers"], ["refugio", "Mi refugio", "home"]];
export default function Pestanas() {
  const { bottom } = useSafeAreaInsets();
  return (
    <>
      <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.fondo }, tabBarActiveTintColor: C.principal, tabBarInactiveTintColor: C.tenue, tabBarStyle: { backgroundColor: C.tarjeta, borderTopColor: C.borde, height: 62 + bottom, paddingTop: 5, paddingBottom: bottom + 5 }, tabBarLabelStyle: { fontFamily: F.medio, fontSize: 11.5, lineHeight: 16 }, tabBarHideOnKeyboard: true }}>
        {PESTANAS.map(([name, title, icono]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color, size }) => <Icon n={icono} c={String(color)} s={size} /> }} />)}
      </Tabs>
      <Permiso />
      <Atajos />
    </>
  );
}

/** Accesos rápidos del ícono, toques en el recordatorio y su programación. */
function Atajos() {
  const router = useRouter();
  const { leyoHoy, lista } = useRacha();
  useEffect(() => { if (lista) void programar(leyoHoy).catch(() => undefined); }, [lista, leyoHoy]);
  useEffect(() => {
    if (Platform.OS === "web") return;
    const ir = (a?: QuickActions.Action | null) => { if (a?.id === "leer") router.navigate({ pathname: "/", params: { iniciar: String(Date.now()) } }); else if (a?.id === "oraculo") router.navigate("/oraculo"); else if (a?.id === "agregar") router.navigate("/agregar"); };
    void QuickActions.setItems([
      { id: "leer", title: "Leer ahora", icon: Platform.OS === "ios" ? "symbol:timer" : undefined },
      { id: "oraculo", title: "Preguntar al Oráculo", icon: Platform.OS === "ios" ? "symbol:sparkles" : undefined },
      { id: "agregar", title: "Añadir un libro", icon: Platform.OS === "ios" ? "symbol:plus" : undefined },
    ]).catch(() => undefined);
    ir(QuickActions.initial);
    const a = QuickActions.addListener(ir), b = Notifications.addNotificationResponseReceivedListener(() => router.navigate("/"));
    return () => { a.remove(); b.remove(); };
  }, [router]);
  return null;
}

/** Primero el permiso de datos; después, la meta del año nuevo. Nunca dos ventanas a la vez. */
function Permiso() {
  const { salir } = useSesion();
  const { data: perfil } = usePerfil();
  const refrescar = useRefrescar();
  const [politica, setPolitica] = useState(false);
  const [contacto, setContacto] = useState<boolean | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  if (!perfil) return null;
  if (!faltaPolitica(perfil.privacy_version, VERSION_POLITICA)) return <MetaNueva />;
  return (
    <Hoja titulo="Tus datos, con tu permiso">
      <T>{perfil.privacy_version ? "Actualizamos la política de tratamiento de datos." : "Antes de seguir, necesitamos tu autorización para tratar tus datos de lectura."}</T>
      <CasillasPolitica politica={politica} setPolitica={setPolitica} contacto={contacto ?? perfil.contact_consent} setContacto={setContacto} />
      <Aviso>{error}</Aviso>
      <Boton ocupado={ocupado} disabled={!politica} onPress={async () => {
        setOcupado(true); setError("");
        const { error } = await supabase.from("profiles").update({ privacy_version: VERSION_POLITICA, contact_consent: contacto ?? perfil.contact_consent }).eq("id", perfil.id);
        if (error) setError(mensaje(error)); else await refrescar("perfil");
        setOcupado(false);
      }}>Aceptar y continuar</Boton>
      <Boton tipo="enlace" disabled={ocupado} onPress={() => void salir()}>Cerrar sesión</Boton>
    </Hoja>
  );
}
function MetaNueva() {
  const usuario = useUsuario();
  const ano = new Date().getFullYear();
  const { data: metas, isFetched } = useMetas();
  const [visto, setVisto] = useState(true);
  const clave = `koa-meta-${ano}`;
  useEffect(() => { void AsyncStorage.getItem(clave).then((v) => setVisto(v === "1")); }, [clave]);
  if (visto || !isFetched || !metas || !shouldAskGoal({ year: ano, goals: metas, since: usuario.created_at ?? null })) return null;
  return <Meta ano={ano} onCerrar={() => { setVisto(true); void AsyncStorage.setItem(clave, "1"); }} />;
}
