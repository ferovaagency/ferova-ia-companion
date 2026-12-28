import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bookmark, Check, ChevronDown, Search } from "lucide-react";
import type { Book } from "@/types";
import { koaDb, userError } from "@/lib/koa-data";
import { currentUser } from "@/hooks/use-reader";
import { findSaga } from "@/lib/sagas.functions";
import { matchesSaga, sagaViews, sameWork, type FoundSaga, type SagaView } from "@/lib/sagas";
import { ErrorNotice } from "./UI";

const STATUS: Record<string, string> = { READ: "Leído", READING: "Leyendo", TBR: "Por leer", PAUSED: "En pausa", ABANDONED: "Abandonado", WISH: "En deseos" };
type Table = { from: (t: string) => any };
type WishRow = { title: string; author: string };

/** Orden de lectura de sagas y universos: las de la persona, las que buscó y algunas populares. */
export function SagaShelf({ books }: { books: Book[] }) {
  const cache = useQueryClient();
  const search = useServerFn(findSaga);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Si la tabla aún no existe, el catálogo y la estantería siguen funcionando.
  const { data: found = [] } = useQuery({ queryKey: ["koa-sagas"], retry: false, queryFn: async () => {
    const { data, error } = await (koaDb as unknown as Table).from("reader_sagas").select("id,name,author,books").order("name");
    return error ? [] : (data as FoundSaga[]);
  } });
  const { data: wishes = [] } = useQuery({ queryKey: ["koa-wish-titles"], queryFn: async () => {
    const { data, error } = await koaDb.from("reader_wishes").select("title,author");
    if (error) throw error;
    return data as WishRow[];
  } });
  const { mine, popular } = useMemo(() => sagaViews(books, found), [books, found]);
  const mineShown = mine.filter((s) => matchesSaga(s, query));
  const popularShown = popular.filter((s) => matchesSaga(s, query));

  async function lookup(name: string, author = "") {
    setBusy(true); setError(""); setNotice("");
    try {
      const { saga, message } = await search({ data: { name, author } });
      if (!saga) { setNotice(message ?? "No encontré esa saga."); return; }
      await cache.invalidateQueries({ queryKey: ["koa-sagas"] });
      setQuery(saga.name);
      setNotice(`Añadí «${saga.name}» a tus sagas.`);
    } catch (e) { setError(userError(e)); } finally { setBusy(false); }
  }
  async function wish(title: string, author: string) {
    setError("");
    try {
      const user = await currentUser();
      const { error } = await koaDb.from("reader_wishes").insert({ user_id: user.id, title, author, cover_url: null, description: "" });
      if (error && error.code !== "23505") throw error;
      await cache.invalidateQueries({ queryKey: ["koa-wish-titles"] });
      setNotice(`«${title}» está en tu lista de deseos.`);
    } catch (e) { setError(userError(e)); }
  }
  async function remove(saga: SagaView) {
    if (!window.confirm(`¿Quitar «${saga.name}» de tus sagas? Tus libros no cambian.`)) return;
    const { error } = await (koaDb as unknown as Table).from("reader_sagas").delete().eq("id", saga.id);
    if (error) setError(userError(error));
    else await cache.invalidateQueries({ queryKey: ["koa-sagas"] });
  }
  const card = (s: SagaView) => <SagaCard key={s.id} saga={s} wishes={wishes} busy={busy} onWish={wish} onRemove={remove} onLookup={lookup} />;

  return (
    <div className="space-y-8">
      <form className="koa-card" onSubmit={(e) => { e.preventDefault(); if (query.trim().length > 1 && !mineShown.length && !popularShown.length) void lookup(query.trim()); }}>
        <label className="koa-label" htmlFor="saga-search">Busca una saga, un universo, un libro o un autor</label>
        <div className="flex flex-col sm:flex-row gap-3 mt-2">
          <input id="saga-search" type="search" className="koa-field flex-1" maxLength={160} value={query} placeholder="Cosmere, Harry Potter, Sarah J. Maas…" onChange={(e) => { setQuery(e.target.value); setNotice(""); }} />
          <button type="button" className="koa-secondary" disabled={busy || query.trim().length < 2} onClick={() => lookup(query.trim())}><Search size={16} />{busy ? "Buscando…" : "Buscar otra saga"}</button>
        </div>
        <p className="koa-muted text-xs mt-2">¿No está en la lista? Koa la busca, contrasta los títulos con un catálogo y la guarda en tus sagas.</p>
        <div role="status">{notice && <p className="mt-3 text-primary">{notice}</p>}</div>
      </form>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {mineShown.length > 0 && <section className="space-y-4"><h2 className="text-xl font-bold">Mis sagas <span className="koa-muted font-normal text-sm">· {mineShown.length}</span></h2><div className="saga-grid">{mineShown.map(card)}</div></section>}
      {!mine.length && !query && <p className="koa-muted">Cuando guardes un libro de una saga, aparecerá aquí con su orden de lectura.</p>}
      {popularShown.length > 0 && <section className="space-y-4"><h2 className="text-xl font-bold">Sagas populares</h2><div className="saga-grid">{popularShown.map(card)}</div></section>}
      {query && !mineShown.length && !popularShown.length && !busy && <p className="koa-muted">No tengo «{query}» a mano. Pulsa «Buscar otra saga» y la busco.</p>}
    </div>
  );
}

function SagaCard({ saga, wishes, busy, onWish, onRemove, onLookup }: { saga: SagaView; wishes: WishRow[]; busy: boolean; onWish: (title: string, author: string) => void; onRemove: (s: SagaView) => void; onLookup: (name: string, author?: string) => void }) {
  const [open, setOpen] = useState(false);
  const id = `saga-${saga.id.replace(/[^\w-]/g, "-")}`;
  const total = saga.total;
  return (
    <article className="koa-card saga-card">
      <button type="button" className="saga-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        <span className="min-w-0">
          {saga.universe && <span className="koa-eyebrow">{saga.universe}</span>}
          <span className="saga-name">{saga.name}</span>
          <span className="koa-muted text-sm">{saga.author} · {saga.volumes.length} {saga.volumes.length === 1 ? "libro" : "libros"}</span>
        </span>
        <ChevronDown size={18} aria-hidden className={open ? "open" : ""} />
      </button>
      {saga.owned > 0 && (
        <div className="mt-3">
          <div className="dash-dist-bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={saga.read} aria-label={`Leídos de ${saga.name}`}><span className="lavender" style={{ width: `${total ? (100 * saga.read) / total : 0}%` }} /></div>
          <p className="koa-muted text-sm mt-2">{saga.read} de {total} {saga.source === "shelf" ? "guardados " : ""}leídos{saga.next ? ` · Siguiente: ${saga.next.title}` : ""}</p>
        </div>
      )}
      {open && (
        <div id={id} className="mt-4 space-y-3">
          {saga.note && <p className="koa-muted text-sm">{saga.note}</p>}
          <ol className="saga-list">
            {saga.volumes.map((b, i) => {
              const wished = wishes.some((w) => sameWork(w, { title: b.title, author: saga.author, aliases: [b.original, b.alt] }));
              const detail = [b.note, b.original && b.original !== b.title ? b.original : "", b.verified === false ? "Por confirmar" : ""].filter(Boolean).join(" · ");
              return (
                <li key={`${b.title}-${i}`}>
                  <span className={`saga-n ${b.shelf?.status === "READ" ? "done" : ""}`}>{b.shelf?.status === "READ" ? <Check size={14} aria-hidden /> : b.n ?? "+"}</span>
                  <span className="min-w-0 flex-1">
                    {b.shelf ? <Link className="font-semibold underline-offset-4 hover:underline" to="/books/$bookId" params={{ bookId: b.shelf.id }}>{b.title}</Link> : <span className="font-semibold">{b.title}</span>}
                    {detail && <small className="koa-muted block">{detail}</small>}
                  </span>
                  {b.shelf ? <span className="koa-muted text-xs shrink-0">{STATUS[b.shelf.status] ?? ""}</span>
                    : wished ? <span className="koa-muted text-xs shrink-0">En deseos</span>
                    : <button type="button" className="saga-wish" aria-label={`Añadir ${b.title} a deseos`} onClick={() => onWish(b.title, saga.author)}><Bookmark size={14} aria-hidden />Deseo</button>}
                </li>
              );
            })}
          </ol>
          {saga.source === "shelf" && <div><p className="koa-muted text-sm mb-2">Aquí solo están los libros que guardaste.</p><button type="button" className="koa-secondary" disabled={busy} onClick={() => onLookup(saga.name, saga.author)}><Search size={16} />Buscar la saga completa</button></div>}
          {saga.source === "search" && <button type="button" className="text-sm underline koa-muted" onClick={() => onRemove(saga)}>Quitar de mis sagas</button>}
        </div>
      )}
    </article>
  );
}
