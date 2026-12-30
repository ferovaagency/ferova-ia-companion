import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Eye, Gift, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { userError } from "@/lib/koa-data";
import { SOCIAL, nativeShare, nativeShareAvailable, shareTargets } from "@/lib/share";
import { ErrorNotice, Modal } from "./UI";

type Client = { from: (t: string) => any; rpc: (fn: string, args?: object) => Promise<{ data: unknown; error: Error | null }> };
const client = supabase as unknown as Client;
type WishLink = { token: string; name: string; message: string; show_reading: boolean };
const linkKey = ["koa-wish-link"];

/** Crea, comparte y apaga el enlace público de la lista de deseos. */
export function WishLinkCard({ name = "" }: { name?: string }) {
  const cache = useQueryClient();
  const { data: link, error: loadError } = useQuery({ queryKey: linkKey, retry: false, queryFn: async () => {
    const { data, error } = await client.from("reader_wish_links").select("token,name,message,show_reading").maybeSingle();
    if (error) throw error;
    return data as WishLink | null;
  } });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name, message: "", show_reading: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (link) setForm({ name: link.name, message: link.message, show_reading: link.show_reading });
    else if (name) setForm((f) => (f.name ? f : { ...f, name }));
  }, [link, name]);
  const url = link ? `${SOCIAL.site}/deseos/${link.token}` : "";
  const text = "Esta es mi lista de deseos lectora 🎁📚 Por si buscas qué regalarme:";
  async function run(fn: () => Promise<{ error: Error | null }>, done: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const { error } = await fn();
      if (error) throw error;
      await cache.invalidateQueries({ queryKey: linkKey });
      setNotice(done);
    } catch (e) { setError(userError(e)); } finally { setBusy(false); }
  }
  const save = (rotate = false) => client.rpc("reader_wish_link_save", { p_name: form.name, p_message: form.message, p_show_reading: form.show_reading, p_rotate: rotate });
  return (
    <section className="koa-card">
      <div className="flex flex-wrap items-center gap-4">
        <span className="dash-stat-icon ember"><Gift size={20} aria-hidden /></span>
        <div className="flex-1 min-w-[14rem]">
          <h2 className="text-lg font-bold">Que te regalen libros</h2>
          <p className="koa-muted text-sm">{link ? "Tu lista de deseos tiene un enlace activo. Quien lo abra la ve sin crear cuenta." : "Comparte tu lista de deseos con un enlace: tus allegados la ven sin crear cuenta."}</p>
        </div>
        <button type="button" className="koa-button" onClick={() => { setError(""); setNotice(""); setOpen(true); }}><Share2 size={16} />{link ? "Compartir o editar" : "Crear mi enlace"}</button>
      </div>
      {open && (
        <Modal title="Mi lista de deseos para regalar" onClose={() => { if (!busy) setOpen(false); }}>
          {error && <ErrorNotice>{error}</ErrorNotice>}
          <p role="status" className="text-primary">{notice}</p>
          {loadError ? <ErrorNotice>{userError(loadError)}</ErrorNotice> : (
            <div className="space-y-5">
              {link && (
                <div className="space-y-3">
                  <input className="koa-field" readOnly value={url} aria-label="Enlace de tu lista" onFocus={(e) => e.currentTarget.select()} />
                  <div className="flex flex-wrap gap-2">
                    {nativeShareAvailable() && <button type="button" className="koa-button" onClick={() => void nativeShare(text, url).catch(() => undefined)}><Share2 size={16} />Compartir…</button>}
                    <button type="button" className="koa-secondary" onClick={() => void navigator.clipboard.writeText(url).then(() => setNotice("Enlace copiado."), () => setNotice("Selecciona el enlace y cópialo."))}><Copy size={16} />Copiar enlace</button>
                    {shareTargets(text, url).filter((t) => t.id === "whatsapp" || t.id === "telegram").map((t) => <a key={t.id} className="koa-secondary" href={t.href} target="_blank" rel="noopener noreferrer">{t.label}</a>)}
                    <a className="koa-secondary" href={`/deseos/${link.token}`} target="_blank" rel="noopener noreferrer"><Eye size={16} />Ver como la verán</a>
                  </div>
                </div>
              )}
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(() => save(), link ? "Cambios guardados." : "Tu enlace está listo."); }}>
                <label className="koa-label">Nombre que verán<input className="koa-field mt-2" required maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label className="koa-label">Mensaje (opcional)<textarea className="koa-field mt-2" rows={3} maxLength={400} placeholder="Se acerca mi cumpleaños…" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
                <label className="flex gap-3"><input type="checkbox" checked={form.show_reading} onChange={(e) => setForm({ ...form, show_reading: e.target.checked })} />Mostrar también qué estoy leyendo y cuántos libros terminé este año</label>
                <p className="koa-muted text-xs">Se verán tu nombre, tu mensaje y los títulos, autores y portadas de tu lista, siempre actualizada. Nunca tu correo, tus reseñas, tu cuaderno ni el resto de tu biblioteca.</p>
                <button className="koa-button" disabled={busy || !form.name.trim()}>{busy ? "Guardando…" : link ? "Guardar cambios" : "Crear enlace"}</button>
              </form>
              {link && (
                <div className="flex flex-wrap gap-4 text-sm border-t border-border pt-4">
                  <button type="button" className="underline" disabled={busy} onClick={() => window.confirm("El enlace actual dejará de funcionar y tendrás uno nuevo. ¿Continuar?") && void run(() => save(true), "Enlace nuevo creado.")}>Cambiar el enlace</button>
                  <button type="button" className="underline" disabled={busy} onClick={() => window.confirm("Nadie podrá ver tu lista con este enlace. ¿Apagarlo?") && void run(() => client.rpc("reader_wish_link_off"), "Enlace apagado.")}>Dejar de compartir</button>
                </div>
              )}
            </div>
          )}
        </Modal>
      )}
    </section>
  );
}
