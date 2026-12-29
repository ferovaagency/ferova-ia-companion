import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { matchesSaga, sagaViews, sameWork, type SagaGroup, type SagaView, type ShelfBook } from "@/compartido/sagas";
import { api } from "@/lib/api";
import { agregarDeseo, editarLibro, useDeseos, useLibros, useRefrescar, useSagasBuscadas } from "@/lib/datos";
import { confirmar } from "@/lib/dispositivo";
import { useUsuario } from "@/lib/sesion";
import { supabase } from "@/lib/supabase";
import { ESTADO, libros as nLibros, mensaje } from "@/lib/textos";
import { Aviso, Barra, Boton, Campo, Fila, Icon, Pantalla, T, Tarjeta } from "@/ui/basicos";
import { useConIA } from "@/ui/ia";
import { C } from "@/ui/tema";

export default function Sagas() {
  const router = useRouter();
  const { id: usuario } = useUsuario();
  const estante = useLibros(), buscadas = useSagasBuscadas(), deseos = useDeseos();
  const refrescar = useRefrescar();
  const { pedir, hoja } = useConIA();
  const [q, setQ] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const { mine, popular, loose } = useMemo(() => sagaViews(estante.data ?? [], buscadas.data ?? []), [estante.data, buscadas.data]);
  const filtra = (g: SagaGroup[]) => g.map((x) => ({ ...x, sagas: x.sagas.filter((s) => matchesSaga(s, q)) })).filter((x) => x.sagas.length);
  const mias = filtra(mine), populares = filtra(popular);
  const hacer = async (cual: string, fn: () => Promise<string | void>) => {
    setOcupado(cual); setError(""); setAviso("");
    try { setAviso((await fn()) ?? ""); } catch (e) { setError(mensaje(e)); } finally { setOcupado(""); }
  };
  const buscar = (nombre: string, autor = "") => pedir(() => void hacer("buscar", async () => {
    const { saga, message } = await api.saga(nombre, autor);
    if (!saga) return message ?? "No encontré esa saga.";
    await refrescar("sagas");
    setQ(saga.name);
    return `Añadí «${saga.name}» a tus sagas.`;
  }));
  const desear = (title: string, author: string) => void hacer(title, async () => { await agregarDeseo(usuario, { title, author }); await refrescar("deseos"); return `«${title}» está en tu lista de deseos.`; });
  const quitar = async (s: SagaView) => {
    if (!(await confirmar(`¿Quitar «${s.name}» de tus sagas?`, "Tus libros no cambian.", "Quitar", true))) return;
    void hacer(s.id, async () => { const { error } = await supabase.from("reader_sagas").delete().eq("id", s.id); if (error) throw error; await refrescar("sagas"); });
  };
  const independiente = (b: ShelfBook) => void hacer(b.id, async () => { await editarLibro(b.id, { series_name: null, series_index: null }); await refrescar("libros"); return `Listo: «${b.title}» queda como libro independiente.`; });

  const tarjeta = (s: SagaView, enGrupo: boolean) => {
    const ver = abierta === s.id;
    return (
      <Tarjeta key={s.id}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: ver }} onPress={() => setAbierta(ver ? null : s.id)}>
          <Fila>
            <View style={{ flex: 1, gap: 2 }}>{!enGrupo && s.universe && <T t="ceja">{s.universe}</T>}<T t="fuerte" style={{ fontSize: 18, lineHeight: 24 }}>{s.name}</T><T t="tenue">{s.author} · {nLibros(s.volumes.length)}</T></View>
            <Icon n={ver ? "chevron-up" : "chevron-down"} c={C.tenue} />
          </Fila>
        </Pressable>
        {s.owned > 0 && <><Barra valor={s.read} total={s.total} etiqueta={`Leídos de ${s.name}`} /><T t="tenue">{s.read} de {s.total} {s.source === "shelf" ? "guardados " : ""}leídos{s.next ? ` · Siguiente: ${s.next.title}` : ""}</T></>}
        {ver && <>
          {s.note && <T t="tenue">{s.note}</T>}
          {s.volumes.map((v, i) => {
            const enDeseos = (deseos.data ?? []).some((w) => sameWork(w, { title: v.title, author: s.author, aliases: [v.original, v.alt] }));
            const detalle = [v.note, v.original && v.original !== v.title ? v.original : "", v.verified === false ? "Sin confirmar" : ""].filter(Boolean).join(" · ");
            const libro = v.shelf;
            return (
              <Fila key={`${v.title}-${i}`} style={{ minHeight: 52 }}>
                <View style={{ minWidth: 32, height: 32, borderRadius: 16, paddingHorizontal: 6, alignItems: "center", justifyContent: "center", backgroundColor: libro?.status === "READ" ? C.menta : C.segundo }}>{libro?.status === "READ" ? <Icon n="checkmark" s={17} c={C.fondo} /> : <T style={{ fontSize: 13, lineHeight: 18 }}>{v.n ?? "+"}</T>}</View>
                <View style={{ flex: 1 }}><T t="fuerte" onPress={libro ? () => router.push(`/libro/${libro.id}`) : undefined} accessibilityRole={libro ? "link" : undefined}>{v.title}</T>{Boolean(detalle) && <T t="tenue">{detalle}</T>}</View>
                {libro ? <T t="tenue">{ESTADO[libro.status]}</T> : enDeseos ? <T t="tenue">En deseos</T> : <Boton tipo="enlace" icono="bookmark-outline" etiqueta={`Añadir ${v.title} a deseos`} disabled={Boolean(ocupado)} onPress={() => desear(v.title, s.author)}>Deseo</Boton>}
              </Fila>
            );
          })}
          {s.source === "shelf" && <Boton tipo="segundo" icono="search" disabled={Boolean(ocupado)} onPress={() => buscar(s.name, s.author)}>Buscar la saga completa</Boton>}
          {s.source === "search" && <Boton tipo="enlace" onPress={() => void quitar(s)}>Quitar de mis sagas</Boton>}
        </>}
      </Tarjeta>
    );
  };
  const grupo = (g: SagaGroup) => g.name ? <View key={g.id} style={{ gap: 12 }}><T t="ceja">Universo {g.name}</T>{g.sagas.map((s) => tarjeta(s, true))}</View> : <View key={g.id}>{tarjeta(g.sagas[0], false)}</View>;
  return (
    <Pantalla titulo="Sagas" refrescar={() => refrescar("libros", "sagas", "deseos")}>
      <Campo etiqueta="Busca una saga, un universo o un autor" maxLength={160} value={q} onChangeText={(v) => { setQ(v); setAviso(""); }} placeholder="Cosmere, Harry Potter, Sarah J. Maas…" autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
      {q.trim().length > 1 && <Boton tipo="segundo" icono="search" ocupado={ocupado === "buscar"} onPress={() => buscar(q.trim())}>{mias.length || populares.length ? "Buscar otra saga" : `Buscar «${q.trim()}»`}</Boton>}
      <Aviso>{error}</Aviso><Aviso tipo="bien">{aviso}</Aviso>
      {mias.length > 0 && <><T t="sub">Mis sagas</T>{mias.map(grupo)}</>}
      {!q && loose.length > 0 && <Tarjeta>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: abierta === "sueltos" }} onPress={() => setAbierta(abierta === "sueltos" ? null : "sueltos")}><Fila><T t="fuerte" style={{ flex: 1 }}>Libros que podrían ser de una saga · {loose.length}</T><Icon n={abierta === "sueltos" ? "chevron-up" : "chevron-down"} c={C.tenue} /></Fila></Pressable>
        {abierta === "sueltos" && <><T t="tenue">Solo tienes un tomo y no he confirmado la saga.</T>{loose.map((b) => <View key={b.id} style={{ gap: 4, borderTopWidth: 1, borderColor: C.borde, paddingTop: 10 }}><T t="fuerte">{b.title}</T><T t="tenue">{b.author} · ¿{b.series_name}?</T><Fila><Boton tipo="enlace" icono="search" disabled={Boolean(ocupado)} onPress={() => buscar(b.series_name!, b.author)}>Buscar saga</Boton><Boton tipo="enlace" disabled={Boolean(ocupado)} onPress={() => independiente(b)}>No es una saga</Boton></Fila></View>)}</>}
      </Tarjeta>}
      {!q && !mine.length && !loose.length && <T t="tenue">Cuando guardes un libro de una saga, aparecerá aquí con su orden de lectura.</T>}
      {populares.length > 0 && <><T t="sub">Sagas populares</T>{populares.map(grupo)}</>}
      {hoja}
    </Pantalla>
  );
}
