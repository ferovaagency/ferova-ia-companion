import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ErrorNotice } from "./UI";
import { StarDisplay, formatStars } from "./StarRating";
import { userError } from "@/lib/koa-data";

export type PublicReview = { id: string; stars: number | null; review: string; tags: string[]; spoiler?: boolean };

/** Reseñas públicas y anónimas de otras personas. Ferova y las editoriales no las escriben ni las borran:
 * si 3 personas distintas reportan una, deja de mostrarse mientras se revisa. */
export function PublicReviews({ title, author, mine, initial }: { title: string; author: string; mine?: string; initial?: PublicReview[] }) {
  const [reporting, setReporting] = useState<string | null>(null); const [reason, setReason] = useState("");
  const [shown, setShown] = useState<Set<string>>(new Set()); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const query = useQuery({ queryKey: ["public-reviews", title, author], initialData: initial, queryFn: async () => {
    const r = await supabase.rpc("reader_public_reviews", { p_title: title, p_author: author }); if (r.error) throw r.error; return (r.data ?? []) as unknown as PublicReview[];
  } });
  const reviews = (query.data ?? []).filter((r) => r.id !== mine);
  if (!query.isLoading && !query.error && !reviews.length) return null;
  return <section className="border-t border-border py-6 mt-6" aria-labelledby="public-reviews-title"><h2 id="public-reviews-title">Reseñas de lectores</h2><p className="koa-muted my-3">Anónimas: nadie ve nombre ni usuario. Si algo no es respetuoso, repórtalo.</p>
    {query.error && <ErrorNotice>{userError(query.error)}</ErrorNotice>}
    {notice && <p role="status" className="text-primary my-3">{notice}</p>}
    <ul className="space-y-4">{reviews.map((r) => <li key={r.id} className="border-b border-border pb-4"><StarDisplay value={r.stars} /> <span className="koa-muted">{r.stars ? formatStars(r.stars) : "Sin estrellas"}</span>{r.spoiler && !shown.has(r.id) ? <div className="mt-2"><p className="koa-muted">Esta reseña tiene spoilers.</p><Button type="button" variant="secondary" className="mt-1" onClick={() => setShown((s) => new Set(s).add(r.id))}>Ver spoiler</Button></div> : <p className="whitespace-pre-wrap break-words mt-2">{r.review}</p>}{r.tags.length > 0 && <p className="koa-muted mt-1">{r.tags.join(" · ")}</p>}
      {reporting === r.id ? <form className="mt-3 max-w-xl space-y-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); try { const x = await supabase.rpc("reader_review_report", { p_id: r.id, p_reason: reason }); if (x.error) throw x.error; setNotice("Reporte enviado. Gracias."); setReporting(null); setReason(""); } catch (err) { setError(userError(err)); } finally { setBusy(false); } }}>
        <label className="block">Motivo del reporte<textarea required minLength={5} maxLength={2000} className="koa-field" value={reason} onChange={(e) => setReason(e.target.value)} /></label>{error && <ErrorNotice>{error}</ErrorNotice>}
        <div className="flex gap-3"><Button disabled={busy} variant="secondary">Enviar reporte</Button><Button type="button" variant="ghost" disabled={busy} onClick={() => { setReporting(null); setError(""); }}>Cancelar</Button></div></form>
        : <Button type="button" variant="ghost" className="mt-2" onClick={() => { setReporting(r.id); setNotice(""); setError(""); }}>Reportar</Button>}</li>)}</ul></section>;
}
