import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { focusManager, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { Stack, type ErrorBoundaryProps } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { InterTight_700Bold } from "@expo-google-fonts/inter-tight/700Bold";
import { Literata_400Regular } from "@expo-google-fonts/literata/400Regular";
import { PlusJakartaSans_400Regular } from "@expo-google-fonts/plus-jakarta-sans/400Regular";
import { PlusJakartaSans_600SemiBold } from "@expo-google-fonts/plus-jakarta-sans/600SemiBold";
import { PlusJakartaSans_700Bold } from "@expo-google-fonts/plus-jakarta-sans/700Bold";
import { ProveedorSesion, useSesion } from "@/lib/sesion";
import { sinConexion } from "@/lib/textos";
import { Boton, Pantalla, T } from "@/ui/basicos";
import { C, F } from "@/ui/tema";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);
const SEMANA = 7 * 24 * 3600_000;
const cache = new QueryClient({ defaultOptions: { queries: { gcTime: SEMANA, networkMode: "always", retry: (n, e) => n < 2 && sinConexion(e) }, mutations: { networkMode: "always", retry: false } } });
// La biblioteca queda en el teléfono para abrirla sin conexión.
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: "koa-cache", throttleTime: 2000 });

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <Pantalla titulo="Algo no salió bien"><T>Tus lecturas están a salvo. Vuelve a intentarlo.</T><Boton onPress={() => void retry()}>Intentar de nuevo</Boton></Pantalla>;
}
export default function Raiz() {
  const [fuentes, falloFuentes] = useFonts({ InterTight_700Bold, Literata_400Regular, PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  useEffect(() => {
    if (Platform.OS === "web") return;
    const s = AppState.addEventListener("change", (v) => focusManager.setFocused(v === "active"));
    return () => s.remove();
  }, []);
  if (!fuentes && !falloFuentes) return null;
  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={cache} persistOptions={{ persister, maxAge: SEMANA, buster: "1" }}>
        <ProveedorSesion><StatusBar style="light" /><Rutas /></ProveedorSesion>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
function Rutas() {
  const { lista, usuario } = useSesion();
  useEffect(() => { if (lista) void SplashScreen.hideAsync().catch(() => undefined); }, [lista]);
  if (!lista) return null;
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: C.fondo }, headerTintColor: C.texto, headerTitleStyle: { fontFamily: F.titulo }, headerShadowVisible: false, headerBackButtonDisplayMode: "minimal", contentStyle: { backgroundColor: C.fondo } }}>
      <Stack.Protected guard={Boolean(usuario)}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="libro/[id]" options={{ title: "" }} />
        <Stack.Screen name="editar/[id]" options={{ title: "Editar libro" }} />
        <Stack.Screen name="agregar" options={{ title: "Añadir un libro" }} />
        <Stack.Screen name="deseos" options={{ title: "Lista de deseos" }} />
        <Stack.Screen name="ajustes" options={{ title: "Ajustes" }} />
      </Stack.Protected>
      <Stack.Protected guard={!usuario}><Stack.Screen name="entrar" options={{ headerShown: false }} /></Stack.Protected>
    </Stack>
  );
}
