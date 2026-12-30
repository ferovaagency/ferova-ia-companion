import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { finishedInYear } from "@/compartido/reading-goal";
import { genreLeanings, monthlyCounts, MONTHS, readingYears, yearComparison } from "@/compartido/reading-stats";
import { localDay } from "@/compartido/reading";
import { useLibros, useMetas, usePerfil, useRacha, useRefrescar, useSesiones, useTerminados } from "@/lib/datos";
import { libros, mensaje } from "@/lib/textos";
import { Aviso, Barra, Boton, BotonIcono, Cargando, Chip, Chips, Fila, Icon, Koa, Pantalla, T, Tarjeta, type Icono } from "@/ui/basicos";
import { Meta } from "@/ui/meta";
import { C } from "@/ui/tema";

export default function Refugio() {
  const router = useRouter();
  const estante = useLibros(), terminados = useTerminados(), sesiones = useSesiones(), metas = useMetas(), perfil = usePerfil();
  const { racha } = useRacha();
  const refrescar = useRefrescar();
  const hoy = localDay(), esteAno = Number(hoy.slice(0, 4));
  const [editar, setEditar] = useState(false);
  const minutos = useMemo(() => (sesiones.data ?? []).filter((s) => s.day.startsWith(String(esteAno))).reduce((n, s) => n + (s.minutes ?? 0), 0), [sesiones.data, esteAno]);
  const meta = metas.data?.find((m) => m.year === esteAno)?.goal ?? null;
  const leidos = terminados.data ? finishedInYear(terminados.data, esteAno) : 0;
  const nombre = perfil.data?.display_name?.split(" ")[0];
  const dato = (icono: Icono, valor: string, texto: string, c: string) => <View key={texto} accessible style={{ flex: 1, alignItems: "center", gap: 3 }}><Icon n={icono} c={c} s={22} /><T t="fuerte" style={{ fontSize: 20, lineHeight: 26 }}>{valor}</T><T t="tenue" style={{ textAlign: "center" }}>{texto}</T></View>;
  const error = terminados.error ?? estante.error;
  return (
    <Pantalla titulo="Mi refugio" derecha={<BotonIcono n="settings-outline" etiqueta="Ajustes" onPress={() => router.push("/ajustes")} />} refrescar={() => refrescar("libros", "terminados", "sesiones", "metas", "perfil")}>
      <Fila><Koa pose="leer" s={76} /><T style={{ flex: 1 }}>{nombre ? `Hola, ${nombre}. ` : ""}Aquí está tu año entre páginas.</T></Fila>
      {!terminados.data && (error ? <Aviso>{mensaje(error)}</Aviso> : <Cargando />)}
      {terminados.data && <>
        <Tarjeta>
          <Fila><T t="sub" style={{ flex: 1 }}>Mi meta {esteAno}</T><Boton tipo="enlace" onPress={() => setEditar(true)}>{meta ? "Cambiar" : "Elegir"}</Boton></Fila>
          {meta ? <><Barra valor={leidos} total={meta} color={C.acento} etiqueta={`Meta ${esteAno}`} /><T t="tenue">{leidos >= meta ? `¡Lo lograste! ${libros(leidos)} de ${meta}.` : `${leidos} de ${libros(meta)}. ${meta - leidos === 1 ? "Falta 1." : `Faltan ${meta - leidos}.`}`}</T></> : <T t="tenue">Llevas {libros(leidos)} este año.</T>}
        </Tarjeta>
        <Tarjeta><Fila style={{ alignItems: "flex-start" }}>{[dato("flame", String(racha), racha === 1 ? "día de racha" : "días de racha", C.acento), dato("book", String(leidos), "leídos este año", C.principal), dato("time", minutos >= 60 ? `${Math.floor(minutos / 60)} h` : `${minutos} min`, "de lectura este año", C.menta)]}</Fila></Tarjeta>
        <Meses terminados={terminados.data} esteAno={esteAno} hoy={hoy} />
        <Generos estante={estante.data ?? []} terminados={terminados.data} ano={esteAno} />
      </>}
      <Boton tipo="segundo" icono="gift-outline" onPress={() => router.push("/deseos")}>Mi lista de deseos para regalar</Boton>
      {editar && <Meta ano={esteAno} onCerrar={() => setEditar(false)} />}
    </Pantalla>
  );
}
type Fin = NonNullable<ReturnType<typeof useTerminados>["data"]>;
const ALTO = 130;
function Meses({ terminados, esteAno, hoy }: { terminados: Fin; esteAno: number; hoy: string }) {
  const [ano, setAno] = useState(esteAno);
  const [mes, setMes] = useState<number | null>(null);
  const ahora = monthlyCounts(terminados, ano), antes = monthlyCounts(terminados, ano - 1);
  const total = ahora.reduce((a, b) => a + b, 0), tope = Math.max(4, ...ahora, ...antes);
  const { current, previous, partial } = yearComparison(terminados, ano, hoy);
  const dif = current - previous, tramo = partial ? "a esta altura del año" : "en todo el año";
  const sinFecha = terminados.filter((c) => !c.finished_at).length;
  return (
    <Tarjeta>
      <T t="sub">Libros que terminaste cada mes</T>
      <Chips>{readingYears(terminados, esteAno).slice(0, 5).map((y) => <Chip key={y} activo={y === ano} onPress={() => { setAno(y); setMes(null); }}>{String(y)}</Chip>)}</Chips>
      <T t="tenue">{libros(total)} en {ano}. {!previous && !current ? "" : !previous ? `Sin lecturas con fecha en ${ano - 1} para comparar.` : dif === 0 ? `Lo mismo que en ${ano - 1} ${tramo}.` : `${libros(Math.abs(dif))} ${dif > 0 ? "más" : "menos"} que en ${ano - 1} ${tramo} (${previous}).`}</T>
      <Fila style={{ gap: 18 }}>{([[ano, C.principal], [ano - 1, "#62658f"]] as const).map(([y, c]) => <Fila key={y} style={{ gap: 7 }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c }} /><T t="tenue">{y}</T></Fila>)}</Fila>
      <View style={{ flexDirection: "row", borderBottomWidth: 1, borderColor: C.borde }}>
        {MONTHS.map((m, i) => (
          <Pressable key={m} accessibilityRole="button" accessibilityLabel={`${m}: ${libros(ahora[i])} en ${ano}, ${antes[i]} en ${ano - 1}`} onPress={() => setMes(mes === i ? null : i)} style={{ flex: 1, height: ALTO, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 2, borderRadius: 6, backgroundColor: mes === i ? C.elevado : undefined }}>
            {[[antes[i], "#62658f"], [ahora[i], C.principal]].map(([n, c], j) => <View key={j} style={{ width: 8, height: (Number(n) / tope) * (ALTO - 10), backgroundColor: String(c), borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />)}
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row" }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>{MONTHS.map((m) => <T key={m} t="tenue" maxFontSizeMultiplier={1.1} style={{ flex: 1, textAlign: "center", fontSize: 12 }}>{m[0]}</T>)}</View>
      <T t="tenue" accessibilityLiveRegion="polite">{mes === null ? "Toca un mes para ver los números." : `${MONTHS[mes]}: ${ahora[mes]} en ${ano} · ${antes[mes]} en ${ano - 1}`}</T>
      {sinFecha > 0 && <T t="tenue">{sinFecha === 1 ? "Hay 1 lectura" : `Hay ${sinFecha} lecturas`} sin fecha de fin que no aparece{sinFecha === 1 ? "" : "n"} aquí.</T>}
    </Tarjeta>
  );
}
function Generos({ estante, terminados, ano }: { estante: NonNullable<ReturnType<typeof useLibros>["data"]>; terminados: Fin; ano: number }) {
  const delAno = genreLeanings(estante, terminados, ano), todos = genreLeanings(estante, terminados, null);
  const g = delAno.total ? delAno : todos;
  if (!g.rows.length) return <Tarjeta><T t="sub">Los géneros que más te llaman</T><T t="tenue">Cuando termines libros con género, aquí verás hacia dónde te inclinas.</T></Tarjeta>;
  const querido = [...g.rows].filter((r) => r.stars !== null).sort((a, b) => b.stars! - a.stars!)[0];
  return (
    <Tarjeta>
      <T t="sub">Los géneros que más te llaman</T>
      <T t="tenue">{delAno.total ? `En ${ano}` : "En todas tus lecturas"}, lo que más leíste fue {g.rows[0].genre} ({Math.round((100 * g.rows[0].count) / g.total)} %).{querido && querido.stars! >= 3.5 ? ` El que mejor valoras: ${querido.genre}, con ${querido.stars!.toFixed(1).replace(".", ",").replace(",0", "")} estrellas de media.` : ""}</T>
      {g.rows.slice(0, 6).map((r) => <View key={r.genre} style={{ gap: 5 }}><Fila><T style={{ flex: 1, fontSize: 15 }}>{r.genre}</T><T t="tenue">{r.count}</T></Fila><Barra valor={r.count} total={g.total} etiqueta={r.genre} /></View>)}
    </Tarjeta>
  );
}
