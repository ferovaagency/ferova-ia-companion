import { useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { BookStatus } from "@/compartido/types";
import { key } from "@/compartido/sagas";
import { useLibros } from "@/lib/datos";
import { ESTADO, ESTADOS, libros, mensaje } from "@/lib/textos";
import { Aviso, Barra, Boton, Campo, Cargando, Chip, Chips, Estrellas, Fila, Icon, Portada, T, Vacio } from "@/ui/basicos";
import { C } from "@/ui/tema";

export default function Biblioteca() {
  const router = useRouter();
  const { data, error, refetch, isRefetching } = useLibros();
  const [estado, setEstado] = useState<BookStatus | null>(null);
  const [busca, setBusca] = useState("");
  const lista = useMemo(() => {
    const q = key(busca);
    return (data ?? []).filter((b) => (!estado || b.status === estado) && (!q || key(`${b.title} ${b.author} ${b.series_name ?? ""}`).includes(q)));
  }, [data, estado, busca]);
  const cabeza = (
    <View style={{ gap: 14, paddingBottom: 14 }}>
      <Fila><T t="titulo" style={{ flex: 1 }}>Biblioteca</T><Boton icono="add" onPress={() => router.push("/agregar")}>Añadir</Boton></Fila>
      {data && data.length > 0 && <>
        <Campo etiqueta="Buscar en tu biblioteca" value={busca} onChangeText={setBusca} placeholder="Título, autor o saga" returnKeyType="search" autoCorrect={false} clearButtonMode="while-editing" />
        <Chips>
          <Chip activo={!estado} onPress={() => setEstado(null)}>{`Todos ${data.length}`}</Chip>
          {(Object.keys(ESTADOS) as BookStatus[]).map((k) => { const n = data.filter((b) => b.status === k).length; return n ? <Chip key={k} activo={estado === k} onPress={() => setEstado(estado === k ? null : k)}>{`${ESTADOS[k]} ${n}`}</Chip> : null; })}
        </Chips>
      </>}
      {error && <Aviso tipo={data ? "info" : "error"}>{data ? "Mostrando lo guardado en este teléfono." : mensaje(error)}</Aviso>}
      <Boton tipo="segundo" icono="gift-outline" onPress={() => router.push("/deseos")}>Mi lista de deseos</Boton>
    </View>
  );
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: C.fondo }}>
      <FlatList data={lista} keyExtractor={(b) => b.id} ListHeaderComponent={cabeza} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 48, width: "100%", maxWidth: 640, alignSelf: "center" }}
        refreshing={isRefetching} onRefresh={() => void refetch()} ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: C.borde }} />}
        ListEmptyComponent={!data ? (error ? <Boton onPress={() => void refetch()}>Intentar de nuevo</Boton> : <Cargando />) : data.length ? <T t="tenue">No hay libros con ese filtro.</T> : <Vacio pose="bienvenida" titulo="Trae tus historias" texto="Escanea el código de barras o escribe el título." />}
        renderItem={({ item: b }) => (
          <Pressable accessibilityRole="button" accessibilityLabel={`${b.title}, de ${b.author}. ${ESTADO[b.status]}`} onPress={() => router.push(`/libro/${b.id}`)} style={({ pressed }) => [{ flexDirection: "row", gap: 14, paddingVertical: 14, alignItems: "center" }, pressed && { opacity: 0.6 }]}>
            <Portada libro={b} ancho={56} />
            <View style={{ flex: 1, gap: 4 }}>
              <T t="fuerte" numberOfLines={2}>{b.title}</T>
              <T t="tenue" numberOfLines={1}>{b.author}</T>
              {b.status === "READING" && b.pages > 0 ? <Barra valor={b.current_page} total={b.pages} color={C.menta} etiqueta="Progreso" /> : b.status === "READ" && b.user_rating ? <Estrellas valor={Number(b.user_rating)} s={15} /> : <T t="tenue">{ESTADO[b.status]}</T>}
            </View>
            <Icon n="chevron-forward" c={C.tenue} />
          </Pressable>
        )}
        ListFooterComponent={lista.length > 8 ? <T t="tenue" style={{ textAlign: "center", paddingTop: 16 }}>{libros(lista.length)}</T> : undefined} />
    </SafeAreaView>
  );
}
