import { useState, type ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { Book } from "@/compartido/types";
import { C, F, KOA } from "./tema";

export type Icono = keyof typeof Ionicons.glyphMap;
export const Icon = ({ n, s = 20, c = C.texto }: { n: Icono; s?: number; c?: string }) => <Ionicons name={n} size={s} color={c} accessible={false} importantForAccessibility="no" />;

const TIPO: Record<string, TextStyle> = {
  titulo: { fontFamily: F.titulo, fontSize: 30, lineHeight: 36, color: C.texto },
  sub: { fontFamily: F.titulo, fontSize: 21, lineHeight: 27, color: C.texto },
  cuerpo: { fontFamily: F.texto, fontSize: 16, lineHeight: 24, color: C.texto },
  fuerte: { fontFamily: F.fuerte, fontSize: 16, lineHeight: 22, color: C.texto },
  tenue: { fontFamily: F.texto, fontSize: 14.5, lineHeight: 21, color: C.tenue },
  ceja: { fontFamily: F.fuerte, fontSize: 13, lineHeight: 18, color: C.acento },
  lectura: { fontFamily: F.lectura, fontSize: 17, lineHeight: 27, color: C.texto },
};
export function T({ t = "cuerpo", style, ...p }: TextProps & { t?: keyof typeof TIPO }) {
  return <Text accessibilityRole={t === "titulo" || t === "sub" ? "header" : undefined} maxFontSizeMultiplier={1.8} style={[TIPO[t], style]} {...p} />;
}

export function Pantalla({ children, titulo, refrescar, derecha, arriba = true }: { children: ReactNode; titulo?: string; refrescar?: () => Promise<unknown>; derecha?: ReactNode; arriba?: boolean }) {
  const [tirando, setTirando] = useState(false);
  return (
    <SafeAreaView edges={arriba ? ["top"] : []} style={{ flex: 1, backgroundColor: C.fondo }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 18, width: "100%", maxWidth: 640, alignSelf: "center" }}
          refreshControl={refrescar ? <RefreshControl tintColor={C.principal} colors={[C.indigo]} refreshing={tirando} onRefresh={() => { setTirando(true); void refrescar().finally(() => setTirando(false)); }} /> : undefined}>
          {titulo && <View style={e.fila}><T t="titulo" style={{ flex: 1 }}>{titulo}</T>{derecha}</View>}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const Tarjeta = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[e.tarjeta, style]}>{children}</View>;
export const Fila = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[e.fila, style]}>{children}</View>;

export function Boton({ children, onPress, icono, tipo = "principal", ocupado, disabled, style, etiqueta }: { children: string; onPress: () => void; icono?: Icono; tipo?: "principal" | "segundo" | "peligro" | "enlace"; ocupado?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; etiqueta?: string }) {
  const color = tipo === "principal" ? C.sobrePrincipal : tipo === "peligro" ? C.error : tipo === "enlace" ? C.principal : C.texto;
  const no = Boolean(disabled || ocupado);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} accessibilityState={{ disabled: no, busy: ocupado }} disabled={no} onPress={onPress}
      style={({ pressed }) => [e.boton, tipo === "principal" ? { backgroundColor: C.principal } : tipo === "enlace" ? { paddingHorizontal: 4 } : { backgroundColor: C.segundo, borderWidth: 1, borderColor: tipo === "peligro" ? C.error : C.borde }, no && { opacity: 0.5 }, pressed && { opacity: 0.75 }, style]}>
      {ocupado ? <ActivityIndicator color={color} /> : icono && <Icon n={icono} c={color} s={19} />}
      <Text maxFontSizeMultiplier={1.6} style={{ fontFamily: F.fuerte, fontSize: 16, color, flexShrink: 1, textAlign: "center" }}>{children}</Text>
    </Pressable>
  );
}
export function BotonIcono({ n, etiqueta, onPress, c = C.texto }: { n: Icono; etiqueta: string; onPress: () => void; c?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={etiqueta} onPress={onPress} hitSlop={4} style={({ pressed }) => [e.redondo, pressed && { opacity: 0.6 }]}><Icon n={n} c={c} s={22} /></Pressable>;
}
export function Chip({ children, activo, onPress }: { children: string; activo?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: activo }} onPress={onPress} style={[e.chip, activo && { backgroundColor: C.principal, borderColor: C.principal }]}>
      <Text maxFontSizeMultiplier={1.6} style={{ fontFamily: F.medio, fontSize: 14.5, color: activo ? C.sobrePrincipal : C.texto }}>{children}</Text>
    </Pressable>
  );
}
export const Chips = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{children}</View>;

export function Campo({ etiqueta, ayuda, style, ...p }: TextInputProps & { etiqueta: string; ayuda?: string }) {
  const [foco, setFoco] = useState(false);
  return (
    <View style={{ gap: 6, flexGrow: 1, flexShrink: 1 }}>
      <T style={{ fontFamily: F.medio, fontSize: 15 }}>{etiqueta}</T>
      <TextInput accessibilityLabel={etiqueta} placeholderTextColor={C.tenue} selectionColor={C.principal} keyboardAppearance="dark" maxFontSizeMultiplier={1.6}
        {...p} onFocus={(ev) => { setFoco(true); p.onFocus?.(ev); }} onBlur={(ev) => { setFoco(false); p.onBlur?.(ev); }}
        style={[e.campo, foco && { borderColor: C.principal }, p.multiline && { minHeight: 110, textAlignVertical: "top" }, p.editable === false && { opacity: 0.6 }, style]} />
      {ayuda && <T t="tenue">{ayuda}</T>}
    </View>
  );
}
export function Casilla({ valor, onCambio, children, disabled }: { valor: boolean; onCambio: (v: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: valor, disabled }} disabled={disabled} onPress={() => onCambio(!valor)} style={{ flexDirection: "row", gap: 12, minHeight: 44, alignItems: "flex-start", paddingVertical: 8, opacity: disabled ? 0.5 : 1 }}>
      <Icon n={valor ? "checkbox" : "square-outline"} c={valor ? C.principal : C.tenue} s={24} />
      <View style={{ flex: 1 }}>{typeof children === "string" ? <T style={{ fontSize: 15 }}>{children}</T> : children}</View>
    </Pressable>
  );
}
export function Aviso({ children, tipo = "error" }: { children?: string | null; tipo?: "error" | "bien" | "info" }) {
  if (!children) return null;
  const c = tipo === "error" ? C.error : tipo === "bien" ? C.menta : C.acento;
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole={tipo === "error" ? "alert" : undefined} style={{ flexDirection: "row", gap: 10, padding: 14, borderRadius: 14, backgroundColor: C.elevado, borderWidth: 1, borderColor: c }}>
      <Icon n={tipo === "error" ? "alert-circle" : tipo === "bien" ? "checkmark-circle" : "information-circle"} c={c} />
      <T style={{ flex: 1, fontSize: 15 }}>{children}</T>
    </View>
  );
}
export function Cargando({ texto = "Cargando…" }: { texto?: string }) {
  return <View accessibilityLiveRegion="polite" style={{ alignItems: "center", gap: 14, paddingVertical: 48 }}><ActivityIndicator color={C.principal} size="large" /><T t="tenue">{texto}</T></View>;
}
export function Vacio({ titulo, texto, pose = "calma", children }: { titulo: string; texto: string; pose?: keyof typeof KOA; children?: ReactNode }) {
  return <Tarjeta style={{ alignItems: "center", gap: 12, paddingVertical: 28 }}><Koa pose={pose} s={120} /><T t="sub" style={{ textAlign: "center" }}>{titulo}</T><T t="tenue" style={{ textAlign: "center" }}>{texto}</T>{children}</Tarjeta>;
}
export const Koa = ({ pose, s = 96 }: { pose: keyof typeof KOA; s?: number }) => <Image source={KOA[pose]} accessible={false} style={{ width: s, height: s, borderRadius: s / 2 }} />;

export function Portada({ libro, ancho = 64 }: { libro: Pick<Book, "title" | "author" | "cover_url">; ancho?: number }) {
  const [fallo, setFallo] = useState<string | null>(null);
  const caja = { width: ancho, height: Math.round(ancho * 1.5), borderRadius: 8, backgroundColor: C.segundo };
  // La foto propia es privada y vive solo en la web: aquí se usa la portada del catálogo.
  const url = libro.cover_url?.replace(/^http:/, "https:");
  if (url && url !== fallo) return <Image source={url} accessibilityLabel={`Portada de ${libro.title}`} contentFit="cover" transition={150} style={caja} onError={() => setFallo(url)} />;
  return <View accessible={false} importantForAccessibility="no-hide-descendants" style={[caja, { padding: 6, justifyContent: "center", borderWidth: 1, borderColor: C.borde }]}><Text allowFontScaling={false} numberOfLines={5} style={{ fontFamily: F.fuerte, fontSize: Math.max(9, ancho / 7.5), color: C.texto, textAlign: "center" }}>{libro.title}</Text></View>;
}

/** De media a cinco estrellas: la mitad izquierda vale media. Tocar el valor actual lo quita. */
export function Estrellas({ valor, onCambio, s = 34 }: { valor: number | null; onCambio?: (v: number | null) => void; s?: number }) {
  const n = Number(valor) || 0;
  const dibujo = [1, 2, 3, 4, 5].map((i) => <Icon key={i} n={n >= i ? "star" : n >= i - 0.5 ? "star-half" : "star-outline"} c={n >= i - 0.5 ? C.acento : C.tenue} s={s} />);
  if (!onCambio) return <View accessible accessibilityLabel={n ? `${String(n).replace(".", ",")} de 5 estrellas` : "Sin valoración"} style={{ flexDirection: "row" }}>{dibujo}</View>;
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel="Estrellas" accessibilityValue={{ text: n ? `${String(n).replace(".", ",")} de 5` : "Sin valoración" }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(ev) => onCambio(ev.nativeEvent.actionName === "increment" ? Math.min(5, n + 0.5) : n <= 0.5 ? null : n - 0.5)} style={{ flexDirection: "row", gap: 6 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={{ paddingVertical: 6 }}>
          {dibujo[i - 1]}
          <View style={[StyleSheet.absoluteFill, { flexDirection: "row" }]}>{[i - 0.5, i].map((v) => <Pressable key={v} testID={`estrella-${v}`} style={{ flex: 1 }} onPress={() => onCambio(n === v ? null : v)} />)}</View>
        </View>
      ))}
    </View>
  );
}
export const Barra = ({ valor, total, color = C.principal, etiqueta }: { valor: number; total: number; color?: string; etiqueta: string }) => (
  <View accessible accessibilityRole="progressbar" accessibilityLabel={etiqueta} accessibilityValue={{ min: 0, max: Math.max(1, total), now: Math.min(valor, Math.max(1, total)) }} style={{ height: 8, borderRadius: 4, backgroundColor: C.segundo, overflow: "hidden" }}>
    <View style={{ height: 8, borderRadius: 4, backgroundColor: color, width: `${total ? Math.min(100, (100 * valor) / total) : 0}%` }} />
  </View>
);

/** Ventana que sube desde abajo. Sin onCerrar no se puede cerrar. */
export function Hoja({ titulo, onCerrar, children }: { titulo: string; onCerrar?: () => void; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" visible onRequestClose={onCerrar ?? (() => {})}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(6,6,24,0.7)" }}>
        {onCerrar && <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onCerrar} />}
        <View accessibilityViewIsModal style={{ maxHeight: "90%", width: "100%", maxWidth: 640, alignSelf: "center", backgroundColor: C.tarjeta, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 1, borderColor: C.borde }}>
          <Fila style={{ paddingHorizontal: 20, paddingTop: 16 }}><T t="sub" style={{ flex: 1 }}>{titulo}</T>{onCerrar && <BotonIcono n="close" etiqueta="Cerrar" onPress={onCerrar} />}</Fila>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 24 + bottom, gap: 16 }}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const e = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", gap: 12 },
  tarjeta: { backgroundColor: C.tarjeta, borderRadius: 20, borderWidth: 1, borderColor: C.borde, padding: 18, gap: 12 },
  boton: { minHeight: 50, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 11, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  redondo: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  chip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 15, paddingVertical: 8, borderRadius: 22, borderWidth: 1, borderColor: C.borde, backgroundColor: C.segundo },
  campo: { minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: C.borde, backgroundColor: C.fondo, color: C.texto, paddingHorizontal: 14, paddingVertical: 12, fontFamily: F.texto, fontSize: 16 },
});
