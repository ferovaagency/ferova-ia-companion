import { createFileRoute, Link } from "@tanstack/react-router";
import { revokeViews } from "@/lib/privacy-cache";
import { useServerFn } from "@tanstack/react-start";
import { uploadProfileMedia } from "@/lib/creative.functions";
import { deviceImage } from "@/lib/image-device";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PageTitle, ErrorNotice } from "@/components/koa/UI";
import { PrivacyPreview } from "@/components/koa/PrivacyPreview";
import { PrivateImage } from "@/components/koa/PrivateImage";
import { socialOptions, profileSchema, type ProfileInput } from "@/lib/social-data";
import { supabase } from "@/integrations/supabase/client";
import { userError } from "@/lib/koa-data";
import { useReader } from "@/hooks/use-reader";
import { DashboardShell, StatCard, WelcomeCard, DistributionCard } from "@/components/koa/Dashboard";
import { ReadingStats } from "@/components/koa/ReadingStats";
import { WishLinkCard } from "@/components/koa/WishLinkCard";
import { ReaderProfileCard } from "@/components/ui/reader-profile-card";
import { BookOpen, BookMarked, CheckCircle2, Heart, House, Share2, Sparkles, UserRound, Users, UsersRound, NotebookPen, List, Settings, Eye } from "lucide-react";
export const Route = createFileRoute("/_authenticated/refuge")({ validateSearch: (s: Record<string, unknown>): { tab?: string } => ({ tab: typeof s.tab === "string" ? s.tab : undefined }), head: () => ({ meta: [{ title: "Mi refugio — Lee con Koa" }, { name: "description", content: "Tu perfil lector, amistades, privacidad y clubes." }, { property: "og:title", content: "Mi refugio — Lee con Koa" }, { property: "og:description", content: "Comparte solo lo que elijas." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }), loader: ({ context }) => context.queryClient.ensureQueryData(socialOptions), component: Refuge });
function Refuge() {
  const queryClient=useQueryClient();const upload=useServerFn(uploadProfileMedia);
  const { data, refetch } = useSuspenseQuery(socialOptions);
  const [form, setForm] = useState<ProfileInput>(data.profile ? profileSchema.parse(data.profile) : { handle: "", name: "", bio: "", visibility: "private", club_id: null, avatar_path: null, cover_path: null });
  const navigateTab = Route.useNavigate(); const tab = Route.useSearch().tab ?? "resumen"; const setTab = (next: string) => void navigateTab({ search: { tab: next === "resumen" ? undefined : next }, replace: true }); const { data: shelf = [] } = useReader();
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [handle, setHandle] = useState(""); const [clubName, setClubName] = useState(""); const [clubDescription, setClubDescription] = useState("");
  const [kind, setKind] = useState<"book" | "rating" | "list" | "bingo">("book"); const [source, setSource] = useState(""); const [visibility, setVisibility] = useState("private"); const [shareClub, setShareClub] = useState(""); const [consent, setConsent] = useState(false);
  async function act(fn: () => Promise<void>) { setBusy(true); setError(""); setNotice(""); try { await fn(); revokeViews(queryClient); await refetch(); setNotice("Guardado."); } catch(e) { setError(userError(e)); } finally { setBusy(false); } }
  async function friend(action: string, target = handle) { await act(async () => { const r = await supabase.rpc("reader_friend_action", { p_handle: target, p_action: action }); if (r.error) throw r.error; }); }
  const sources = kind === "list" ? data.lists.map(l => ({ id: l.id, label: l.name })) : kind === "bingo" ? data.bingos.filter(b => b.state === "active").map(b => ({ id: b.id, label: b.title })) : data.books.map(b => ({ id: b.id, label: b.title }));
  return <><PageTitle eyebrow="Un espacio propio" title="Mi refugio"  />{error && <ErrorNotice>{error}</ErrorNotice>}{notice && <p role="status" className="text-primary my-3">{notice}</p>}
    <DashboardShell title="Mi refugio" active={tab} onChange={setTab}
      nav={[
        { id: "resumen", label: "Resumen", icon: House, group: "Mi refugio" },
        { id: "perfil", label: "Mi perfil", icon: UserRound, group: "Mi refugio" },
        { id: "compartir", label: "Compartir", icon: Share2, group: "Mi refugio", badge: data.shares.length || undefined },
        { id: "amistades", label: "Amistades", icon: Users, group: "Comunidad", badge: data.connections.filter(c => c.state === "pending" && c.incoming).length || undefined },
        { id: "clubes", label: "Clubes", icon: UsersRound, group: "Comunidad", badge: data.invites.length || undefined },
      ]}
      footer={<div className="dash-me"><PrivateImage path={form.avatar_path} alt="" className="dash-me-avatar" fallback={<img src="/koa/icon.webp" alt="" className="dash-me-avatar" />} /><span><b>{form.name || "Tu perfil"}</b><small>{form.handle ? "@" + form.handle : "Sin @nombre aún"}</small></span></div>}>
    {tab === "resumen" && <div className="dash-grid">
      <WelcomeCard title={"Hola" + (form.name ? ", " + form.name.split(" ")[0] : "") + " 👋"} subtitle="Así va tu refugio lector." image="/koa/celebrate.webp"
        items={[
          { icon: BookOpen, value: shelf.filter(b => b.status === "READING").length, label: "Leyendo ahora" },
          { icon: CheckCircle2, value: shelf.filter(b => b.status === "READ").length, label: "Leídos", tone: "mint" },
          { icon: BookMarked, value: shelf.filter(b => b.status === "TBR").length, label: "Por leer", tone: "ember" },
        ]} />
      <ReaderProfileCard name={form.name || "Tu perfil lector"} subtitle={form.handle ? "@" + form.handle + " · " + ({ private: "Solo yo", friends: "Amistades", club: "Un club", public: "Público" } as Record<string, string>)[form.visibility] : "Elige tu @nombre en Mi perfil"}
        cover={<PrivateImage path={form.cover_path} alt="" className="rpc-cover-img" />}
        avatar={<PrivateImage path={form.avatar_path} alt="" className="rpc-avatar-img" fallback={<img src="/koa/icon.webp" alt="" className="rpc-avatar-img" />} />}
        corner={<button type="button" className="rpc-corner-btn" aria-label="Editar perfil" onClick={() => setTab("perfil")}><Sparkles size={15} /></button>}
        stats={[
          { icon: CheckCircle2, value: shelf.filter(b => b.status === "READ").length, label: "Leídos" },
          { icon: Users, value: data.connections.filter(c => c.state === "accepted").length, label: "Amistades" },
          { icon: Heart, value: data.shares.filter(s => s.visibility !== "private").length, label: "Compartidos" },
        ]}
        action={data.profile ? <Link className="koa-button w-full" to="/u/$handle" params={{ handle: data.profile.handle }}><Eye size={16} />Ver mi perfil</Link> : <button type="button" className="koa-button w-full" onClick={() => setTab("perfil")}>Crear mi perfil</button>} />
      <div className="dash-stats">
        <StatCard label="En tu biblioteca" value={shelf.length} icon={BookOpen} />
        <StatCard label="Amistades" value={data.connections.filter(c => c.state === "accepted").length} icon={Users} tone="mint" />
        <StatCard label="Clubes" value={data.clubs.length} icon={UsersRound} tone="ember" />
        <StatCard label="Listas" value={data.lists.length} icon={List} tone="rose" />
      </div>
      <DistributionCard title="Tu biblioteca por estado" subtitle="Cuántos libros tienes en cada estante"
        rows={[
          { label: "Leyendo", value: shelf.filter(b => b.status === "READING").length },
          { label: "Por leer", value: shelf.filter(b => b.status === "TBR").length, tone: "ember" },
          { label: "Leídos", value: shelf.filter(b => b.status === "READ").length, tone: "mint" },
          { label: "En pausa", value: shelf.filter(b => b.status === "PAUSED").length, tone: "rose" },
          { label: "Abandonados", value: shelf.filter(b => b.status === "ABANDONED").length, tone: "rose" },
        ]} />
      <section className="dash-card">
        <h3 className="dash-card-title">Atajos</h3>
        <div className="grid grid-cols-3 gap-2 mt-4">
          <Link to="/notebook" search={{ book: undefined }} className="dash-shortcut"><NotebookPen size={18} />Cuaderno</Link>
          <Link to="/lists" className="dash-shortcut"><List size={18} />Listas</Link>
          <Link to="/settings" className="dash-shortcut"><Settings size={18} />Ajustes</Link>
        </div>
      </section>
    </div>}
    {tab === "resumen" && <ReadingStats shelf={shelf} />}
    {tab === "perfil" && <section className="koa-card"><h2>Mi perfil</h2><PrivateImage path={form.cover_path} alt="Mi imagen de portada" className="w-full max-h-60 object-cover rounded-md mt-4" /><PrivateImage path={form.avatar_path} alt="Mi avatar" className="w-24 h-24 object-cover rounded-full mt-4" />
      <form className="grid sm:grid-cols-2 gap-4 mt-4" onSubmit={e => { e.preventDefault(); void act(async () => { const fields = profileSchema.parse(form); const r = await supabase.from("reader_social_profiles").upsert({ ...fields, user_id: data.id }); if (r.error) throw r.error; }); }}>
        <label>@Nombre único<input className="koa-field" required pattern="[a-z0-9_]{3,30}" minLength={3} maxLength={30} value={form.handle} onChange={e => setForm({ ...form, handle: e.target.value.toLowerCase() })} /></label><label>Nombre visible<input className="koa-field" maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
        <label className="sm:col-span-2">Sobre mí<textarea className="koa-field" maxLength={1200} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} /></label>
        <label>Quién ve mi perfil<select className="koa-field" value={form.visibility} onChange={e => setForm({ ...form, visibility: e.target.value as ProfileInput["visibility"], club_id: e.target.value === "club" ? data.clubs[0]?.id ?? null : null })}><option value="private">Solo yo</option><option value="friends">Amistades aceptadas</option><option value="club">Un club</option><option value="public">Público</option></select></label>
        {form.visibility === "club" && <label>Club del perfil<select required className="koa-field" value={form.club_id ?? ""} onChange={e => setForm({ ...form, club_id: e.target.value })}><option value="">Seleccionar…</option>{data.clubs.filter(c => !data.invites.some(i => i.club_id === c.id)).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
        {(["avatar", "cover"] as const).map(type => <label key={type}>{type === "avatar" ? "Foto de perfil" : "Portada"}<input className="koa-field" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (!file) return; void act(async () => { const {path} = await upload({data:{kind:type,image:await deviceImage(file)}}); setForm(prev => ({ ...prev, [type === "avatar" ? "avatar_path" : "cover_path"]: path })); }); }} /></label>)}
        <p className="koa-muted sm:col-span-2">Tu cuaderno, emociones y biblioteca no se publican con el perfil. JPG, PNG o WebP; máximo 5 MB.</p><div><Button disabled={busy}>{busy ? "Guardando…" : "Guardar perfil"}</Button></div>
      </form>{data.profile && <div className="flex flex-wrap gap-3 mt-4"><Link className="koa-secondary" to="/u/$handle" params={{ handle: data.profile.handle }}>Ver mi perfil</Link><Link className="koa-secondary" to="/u/$handle" params={{ handle: data.profile.handle }} search={{ preview: true }}>Vista pública sin sesión</Link></div>}
    </section>}
    
    {tab === "compartir" && <div className="mb-5"><WishLinkCard name={form.name} /></div>}{tab === "compartir" && <div className="koa-card mb-5"><PrivacyPreview clubs={data.clubs}/></div>}{tab === "compartir" && <section className="koa-card"><h2>Compartir por elección</h2><form className="grid sm:grid-cols-2 gap-4 mt-4" onSubmit={e => { e.preventDefault(); void act(async () => { if (!consent && visibility !== "private") throw new Error("Confirma el contenido que deseas compartir."); const r = await supabase.rpc("reader_share", { p_kind: kind, p_source: source, p_visibility: visibility, ...(visibility === "club" ? { p_club: shareClub } : {}) }); if (r.error) throw r.error; setConsent(false); }); }}><label>Contenido<select className="koa-field" value={kind} onChange={e => { setKind(e.target.value as typeof kind); setSource(""); setConsent(false); }}><option value="book">Libro: título y autor</option><option value="rating">Valoración: título, autor y estrellas</option><option value="list">Lista: nombre, descripción y títulos</option><option value="bingo">Bingo activo: condiciones, sin progreso</option></select></label><label>Seleccionar<select className="koa-field" required value={source} onChange={e => setSource(e.target.value)}><option value="">Seleccionar…</option>{sources.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label><label>Visibilidad<select className="koa-field" value={visibility} onChange={e => { setVisibility(e.target.value); setConsent(false); }}><option value="private">Solo yo</option><option value="friends">Amistades</option><option value="club">Un club</option><option value="public">Público</option></select></label>{visibility === "club" && <label>Club<select required className="koa-field" value={shareClub} onChange={e => setShareClub(e.target.value)}><option value="">Seleccionar…</option>{data.clubs.filter(c => !data.invites.some(i => i.club_id === c.id)).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}<label className="flex gap-3 sm:col-span-2"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />Confirmo compartir solo los campos indicados; una lista incluye sus títulos actuales y futuros.</label><div><Button disabled={busy || !source}>Guardar visibilidad</Button></div></form>
      <ul className="space-y-3 mt-4">{data.shares.map(s => <li key={s.id} className="flex flex-wrap gap-3 items-center"><span className="break-words">{s.kind} · {data.books.find(b => b.id === s.source_id)?.title ?? data.lists.find(l => l.id === s.source_id)?.name ?? data.bingos.find(b => b.id === s.source_id)?.title} · {s.visibility}</span><Button variant="secondary" disabled={busy} onClick={() => act(async () => { const r = await supabase.rpc("reader_share", { p_kind: s.kind, p_source: s.source_id, p_visibility: "private" }); if (r.error) throw r.error; })}>Volver a privado</Button></li>)}</ul>
    </section>}
    {tab === "amistades" && <section className="koa-card"><h2>Amistades</h2><label className="block mt-4 max-w-md">@Nombre de la persona<input className="koa-field" value={handle} onChange={e => setHandle(e.target.value)} /></label><div className="flex flex-wrap gap-2 mt-3"><Button disabled={busy || !handle} onClick={() => friend("request")}>Enviar solicitud</Button><Button variant="secondary" disabled={busy || !handle} onClick={() => window.confirm("¿Bloquear a esta persona? Se elimina la amistad y deja de ver tu perfil.") && friend("block")}>Bloquear</Button><Button variant="secondary" disabled={busy || !handle} onClick={() => friend("unblock")}>Desbloquear</Button><Button variant="secondary" disabled={!handle} asChild><Link to="/u/$handle" params={{ handle: handle.replace(/^@/, "") || "_" }}>Ver perfil</Link></Button></div>
      {!data.connections.length && <p className="koa-muted mt-4">Aún no tienes solicitudes ni amistades.</p>}{data.connections.map(c => <div key={c.handle} className="flex flex-wrap gap-3 items-center border-b border-border py-4"><span>@{c.handle} · {c.state === "accepted" ? "Amistad" : c.incoming ? "Solicitud recibida" : "Solicitud enviada"}</span>{c.state === "pending" && c.incoming && <Button disabled={busy} onClick={() => friend("accept", c.handle)}>Aceptar</Button>}<Button variant="secondary" disabled={busy} onClick={() => window.confirm("¿Seguro? Esta acción quita la amistad o la solicitud.") && friend(c.state === "accepted" ? "remove" : "reject", c.handle)}>{c.state === "accepted" ? "Eliminar amistad" : "Rechazar / cancelar"}</Button></div>)}
    </section>}
    {tab === "clubes" && <section className="koa-card"><h2>Mis clubes</h2><form className="grid sm:grid-cols-2 gap-4 mt-4" onSubmit={e => { e.preventDefault(); void act(async () => { const r = await supabase.rpc("reader_club_action", { p_action: "create", p_name: clubName, p_description: clubDescription, p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone }); if (r.error) throw r.error; setClubName(""); setClubDescription(""); }); }}><label>Nombre del club<input required maxLength={120} className="koa-field" value={clubName} onChange={e => setClubName(e.target.value)} /></label><label>Descripción<input maxLength={1200} className="koa-field" value={clubDescription} onChange={e => setClubDescription(e.target.value)} /></label><div className="flex flex-wrap gap-3"><Button disabled={busy}>Crear club privado</Button>{<Button type="button" variant="secondary" disabled={busy || !clubName} onClick={() => void act(async () => { const client = supabase as unknown as { rpc: (fn: string, args: object) => Promise<{ error: Error | null }> }; const r = await client.rpc("reader_open_club_create", { p_name: clubName, p_description: clubDescription, p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone }); if (r.error) throw r.error; setClubName(""); setClubDescription(""); })}>Crear club abierto</Button>}<p className="koa-muted text-sm basis-full">El club abierto es solo para editoriales verificadas.</p></div></form>
      {data.clubs.map(c => { const invited = data.invites.some(i => i.club_id === c.id); return <article key={c.id} className="border-t border-border py-5 mt-4"><h3>{c.name}</h3><p className="koa-muted my-3">{c.description}</p>{invited ? <div className="flex gap-3"><Button disabled={busy} onClick={() => act(async () => { const r = await supabase.rpc("reader_club_action", { p_action: "join", p_club: c.id }); if (r.error) throw r.error; })}>Aceptar invitación</Button><Button variant="secondary" disabled={busy} onClick={() => act(async () => { const r = await supabase.rpc("reader_club_action", { p_action: "decline", p_club: c.id }); if (r.error) throw r.error; })}>Rechazar</Button></div> : <Link className="koa-secondary" to="/clubs/$clubId" params={{ clubId: c.id }}>Entrar al club</Link>}</article>; })}
    </section>}</DashboardShell></>;
}