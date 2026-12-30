import { PageTitle, KoaMessage, Modal as KoaModal } from "@/components/koa/UI";
import { Button } from "@/components/ui/button";
import { Wishlist } from "@/components/koa/Wishlist";
import { userError } from "@/lib/koa-data";
import type { LucideIcon } from "lucide-react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen, Plus, Sparkles, Library, Search, Trash2, Loader2, LogOut, Edit,
  ChevronRight, Wind, AlertCircle, Filter, X, Target, BookMarked, CheckCircle2, MessageSquare, ShoppingCart,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { ReadingJournal, SessionForm, type Completion, type Session } from "@/components/ReadingJournal";
import { ReaderWelcome } from "@/components/ReaderWelcome";
import { GoodreadsImport } from "@/components/GoodreadsImport";
import { IsbnEntry } from "@/components/IsbnEntry";
import { BookCover } from "@/components/BookCover";
import { EditBookModal } from "@/components/EditBookModal";
import type { Book, BookStatus, RecommendationOption, RecommendationResult } from "@/types";
import { enrichBook, recommendBook } from "@/lib/books.functions";
import { ensureMembership } from "@/lib/membership.functions";
import { submitFeedback } from "@/lib/feedback.functions";
import { amazonWishlistUrl } from "@/lib/amazon";
import { getSessionUser } from "@/lib/session-user";
import { localDay } from "@/lib/reading";
import { DateField, readingZone, saveFinishedDate } from "@/components/koa/ReadDate";
import { FinishedReview } from "@/components/koa/FinishedReview";
import { GoalDialog } from "@/components/koa/NewYearGoal";
import { goalKey, saveGoal, useGoals } from "@/hooks/use-goal";
import { finishedInYear } from "@/lib/reading-goal";
import { useQueryClient } from "@tanstack/react-query";
import { ReadingTrail } from "@/components/ui/reading-trail";

// Última biblioteca cargada por lector, solo en memoria de esta pestaña (se pierde al recargar).
const librarySnapshots = new Map<string, { books: Book[]; sessions: Session[]; completed: Completion[]; guide: boolean }>();
if (typeof window !== "undefined") supabase.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") librarySnapshots.clear(); });

export const Route = createFileRoute("/_authenticated/library")({
  head: () => ({
    meta: [
      { title: "Mi Biblioteca — Lee con Koa" },
      { name: "description", content: "Tu estantería personal: organiza libros, sigue tu progreso de lectura y consulta al Oráculo." },
      { property: "og:title", content: "Mi Biblioteca — Lee con Koa" },
      { property: "og:description", content: "Tu santuario lector privado: TBR, progreso y recomendaciones del Oráculo." },
      { property: "og:url", content: "https://librero-ia.ferova.com.co/library" },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [
      { rel: "canonical", href: "https://librero-ia.ferova.com.co/library" },
    ],
  }),
  component: LibraryPage,
});

const STATUS_LABEL: Record<BookStatus, string> = { TBR: "Por leer", READING: "Leyendo", READ: "Leídos", PAUSED: "Pausados", ABANDONED: "Abandonados" };
const STATUS_ORDER: BookStatus[] = ["READING", "TBR", "PAUSED", "READ", "ABANDONED"];

function LibraryPage() {
  const navigate = useNavigate();
  const enrich = useServerFn(enrichBook);
  const recommend = useServerFn(recommendBook);
  const ensureMembershipFn = useServerFn(ensureMembership);
  const [books, setBooks] = useState<Book[]>([]);
  const userIdRef = useRef<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const cache = useQueryClient();
  const { data: goalData } = useGoals();
  const year = new Date().getFullYear();
  // Quien llegó este año conserva la meta de su perfil; de un año a otro se elige una nueva.
  const goalRow = goalData?.goals.find((g) => g.year === year);
  const newcomer = !!goalData && !goalData.goals.length && (!goalData.since || new Date(goalData.since).getFullYear() === year);
  const readingGoal = goalRow?.goal ?? (goalData && (goalData.legacy || newcomer) ? goalData.base : null);

  const [sessions,setSessions]=useState<Session[]>([]);
  const [completed,setCompleted]=useState<Completion[]>([]);
  const [journalError,setJournalError]=useState("");
  const [editingSession,setEditingSession]=useState<Session>();
  const [guide,setGuide]=useState(false);
  const [guideError,setGuideError]=useState("");
  const [importOpen,setImportOpen]=useState(false);
  const [importBusy,setImportBusy]=useState(false);
  const [search, setSearch] = useState("");
  const [filterGenre, setFilterGenre] = useState("Todos");
  const [statusFilter,setStatusFilter]=useState<BookStatus|"ALL"|"WISH">("ALL");
  const [moodFilter,setMoodFilter]=useState("");
  const [grid,setGrid]=useState(true);
  const [shelf,setShelf]=useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [enriching, setEnriching] = useState(false);

  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [finishing, setFinishing] = useState<Book | null>(null);
  const [reviewing, setReviewing] = useState<Book | null>(null);
  const [addStatus, setAddStatus] = useState<"TBR" | "READING" | "READ">("TBR");
  const [addDay, setAddDay] = useState(localDay());
  const [updatingProgressId, setUpdatingProgressId] = useState<string | null>(null);

  // Recommendation
  const [view, setView] = useState<"library" | "recommendation">("library");
  const [userInput, setUserInput] = useState("");
  const [recommendation, setRecommendation] = useState<RecommendationResult | null>(null);
  const [savingRec,setSavingRec]=useState(false);
  const [recError,setRecError]=useState("");
  const [recLoading, setRecLoading] = useState(false);

  // Goal editor
  const [editingGoal, setEditingGoal] = useState(false);
  const [askGoal, setAskGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(12);

  // Feedback
  const [showFeedback, setShowFeedback] = useState(false);

  // Load user, profile, books
  useEffect(() => {
    (async () => {
      const { data: u } = await getSessionUser();
      setUserEmail(u.user?.email ?? null);
      if (!u.user) return;
      userIdRef.current = u.user.id;
      // Volver a la biblioteca muestra al instante lo último cargado y lo actualiza detrás.
      const snap = librarySnapshots.get(u.user.id);
      if (snap) {
        setBooks(snap.books); setSessions(snap.sessions); setCompleted(snap.completed);
        setGuide(snap.guide);
        setLoading(false);
      }
      // La membresía (cortesías, rol admin) se sincroniza una vez por sesión y sin frenar la carga.
      const key = `koa-membership-${u.user.id}`;
      let cached: string | null = null;
      try { cached = sessionStorage.getItem(key); } catch { /* almacenamiento bloqueado */ }
      if (cached) setIsAdmin(cached === "admin");
      else void ensureMembershipFn().then((m) => { setIsAdmin(Boolean(m.isAdmin)); try { sessionStorage.setItem(key, m.isAdmin ? "admin" : "reader"); } catch { /* sin almacenamiento */ } }).catch(() => {});

      const [{ data: prof }] = await Promise.all([
        supabase.from("profiles").select("onboarding_finished_at").eq("id", u.user.id).maybeSingle(),
        refreshAll(),
      ]);
      if (prof) {
        setGuide(!prof.onboarding_finished_at);
      }
      setLoading(false);
    })().catch(e=>{setActionError(userError(e));setLoading(false);});

    const channel = supabase
      .channel("books-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "books" }, refreshBooks)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshBooks() {
    const list:Book[]=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await supabase.from("books").select("*").order("created_at",{ascending:false}).order("id").range(offset,offset+499);
      if(error) {setActionError("No se pudo actualizar la biblioteca.");return null;}
      list.push(...data);
      if(data.length<500) break;
    }
    setBooks(list);
    return list;
  }

  useEffect(() => {
    if (!loading && userIdRef.current) librarySnapshots.set(userIdRef.current, { books, sessions, completed, guide });
  }, [loading, books, sessions, completed, guide]);

  async function refreshAll() {
    // Libros, sesiones y lecturas terminadas a la vez (antes iban una detrás de otra).
    const loadSessions = async () => {
      const all:Session[]=[];
      for(let offset=0;;offset+=500){
        const {data,error}=await supabase.from("reading_sessions").select("*").order("day",{ascending:false}).order("id").range(offset,offset+499);
        if(error) throw error;
        all.push(...data);
        if(data.length<500) return all;
      }
    };
    const loadCompleted = async () => {
      const all:Completion[]=[];
      for(let offset=0;;offset+=500){
        const {data,error}=await supabase.from("completed_readings").select("*").order("finished_at",{ascending:false}).order("book_id").order("cycle").range(offset,offset+499);
        if(error) throw error;
        all.push(...data);
        if(data.length<500) return all;
      }
    };
    const [list, journal] = await Promise.all([
      refreshBooks(),
      Promise.all([loadSessions(), loadCompleted()]).then(([a,b])=>({a,b})).catch(()=>null),
    ]);
    if(journal){setSessions(journal.a);setCompleted(journal.b);setJournalError("");}
    else setJournalError("No se pudo cargar el historial.");
    return list;
  }

  // Terminar un libro desde el registro de páginas también abre la valoración.
  async function sessionSaved(before: Book) {
    const now = (await refreshAll())?.find((b) => b.id === before.id);
    if (now?.status === "READ" && before.status !== "READ") setReviewing(now);
  }

  async function finishGuide(){
    const {data}=await getSessionUser();
    if(!data.user)return;
    const {error}=await supabase.from("profiles").update({onboarding_finished_at:new Date().toISOString()}).eq("id",data.user.id).select("id").single();
    if(error){setGuideError("No se pudo guardar la guía. Vuelve a intentarlo.");return;}
    setGuide(false);setGuideError("");
  }

  const logout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/" });
  };

  const genres = useMemo(() => {
    const set = new Set(books.map((b) => b.genre).filter(Boolean));
    return ["Todos", ...Array.from(set)];
  }, [books]);

  const filtered = useMemo(() => {
    return books.filter((b) => {
      const m = b.title.toLowerCase().includes(search.toLowerCase()) ||
        b.author.toLowerCase().includes(search.toLowerCase()) || b.moods.some(m=>m.toLowerCase().includes(search.toLowerCase()));
      const g = filterGenre === "Todos" || b.genre === filterGenre;
      return m && g && (!moodFilter||b.moods.includes(moodFilter));
    });
  }, [books, search, filterGenre,moodFilter]);

  const grouped = useMemo(() => {
    const out: Record<BookStatus, Book[]> = { TBR: [], READING: [], READ: [], PAUSED: [], ABANDONED: [] };
    filtered.forEach((b) => out[b.status].push(b));
    return out;
  }, [filtered]);

  const stats = useMemo(() => {
    const finished = books.filter((b) => b.status === "READ");
    const timed=sessions.filter(s=>s.minutes);
    const minutes=timed.reduce((n,s)=>n+(s.minutes??0),0);
    const pages=timed.reduce((n,s)=>n+s.to_page-s.from_page,0);
    return { readCount: finished.length, avgSpeed: minutes?Math.round(pages*250/minutes):null };
  }, [books,sessions]);

  // ----- Actions -----
  const handleQuickAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const title = String(fd.get("title") || "").trim();
    const author = String(fd.get("author") || "").trim();
    if (!title) return;
    setEnriching(true);
    setActionError(null);
    try {
      const enriched = await enrich({ data: { title, author: author || undefined } });
      const { data: u } = await getSessionUser();
      if (!u.user) return;
      const { data: added, error } = await supabase.from("books").insert({
        user_id: u.user.id,
        title: enriched.title,
        author: enriched.author,
        genre: enriched.genre,
        pages: enriched.pages,
        moods: enriched.moods,
        series_name: enriched.series_name ?? null,
        series_index: enriched.series_index ?? null,
        description: enriched.description,
        cover_url: enriched.cover_url ?? null,
        status: addStatus === "READING" ? "READING" : "TBR",
        started_reading_at: addStatus === "READING" ? new Date().toISOString() : null,
      }).select("*").single();
      if (error) throw error;
      // Leído: se marca después del alta para que quede en el historial con su fecha.
      if (addStatus === "READ") await markRead(added, addDay);
      form.reset();
      setAddStatus("TBR"); setAddDay(localDay());
      setIsAdding(false);
      await refreshBooks();
    } catch (err: any) {
      setActionError(err?.message || "No pude guardar el libro. Inténtalo de nuevo.");
    } finally {
      setEnriching(false);
    }
  };

  /** Marca como leído y, si la fecha no es hoy, guarda el día en que se terminó. */
  const markRead = async (book: Book, day: string) => {
    // Terminar hoy un libro en curso cuenta como día de lectura; una fecha pasada no.
    if (book.status === "READING" && day === localDay()) {
      const { error } = await supabase.rpc("finish_active_book", {
        p_book: book.id, p_cycle: book.reading_cycle, p_zone: readingZone(),
      });
      if (error) throw Error("No se pudo registrar la finalización. Vuelve a intentarlo.");
    } else {
      const { error } = await supabase.from("books")
        .update({ status: "READ", finished_reading_at: new Date().toISOString(), current_page: book.pages || 0 })
        .eq("id", book.id).eq("status", book.status);
      if (error) throw Error("No se pudo cambiar el estado.");
    }
    if (day !== localDay()) {
      const { data: fresh, error } = await supabase.from("books").select("id,reading_cycle").eq("id", book.id).single();
      if (error) throw error;
      await saveFinishedDate(fresh, day);
    }
    await refreshAll();
  };

  const updateStatus = async (book: Book, status: BookStatus) => {
    if (status === "READ") { setFinishing(book); return; }
    // Volver a «Por leer» borra el avance y abandonar saca el libro de la lectura: se confirma.
    if (status === "TBR" && (book.current_page > 0 || book.status === "READING") && !window.confirm(`¿Mover «${book.title}» a Por leer? Se reinicia tu avance de páginas en este libro.`)) return;
    if (status === "ABANDONED" && !window.confirm(`¿Marcar «${book.title}» como abandonado?`)) return;
    const patch: Partial<Book> = { status };
    const now = new Date().toISOString();
    if (status === "READING") {
      patch.started_reading_at = book.started_reading_at ?? now;
    } else if(status==="TBR") {
      patch.started_reading_at = null;
      patch.finished_reading_at = null;
      patch.reading_speed_days = null;
      patch.current_page = 0;
    }
    const {error}=await supabase.from("books").update(patch).eq("id",book.id).eq("status",book.status);
    if(error) {setJournalError("No se pudo cambiar el estado.");return;}
    await refreshAll();
  };

  const saveEdit = async (fields: Partial<Book>) => {
    if (!editingBook) return;
    const {error}=await supabase.from("books").update(fields).eq("id", editingBook.id);
    if(error)throw error;
    await refreshBooks();
  };

  const removeBook = async (id: string) => {
    if (!confirm("¿Eliminar este libro de tu estantería?")) return;
    const {error}=await supabase.from("books").delete().eq("id", id);
    if(error){setActionError(userError(error));return;}
    await refreshAll();
  };

  const storeGoal = async () => {
    if (!goalData) return;
    try {
      await saveGoal(year, goalDraft, goalData.userId);
      await cache.invalidateQueries({ queryKey: goalKey });
      setEditingGoal(false);
    } catch (e) { setActionError(userError(e)); }
  };

  const askOracle = async (exclude: string[] = []) => {
    if (!userInput.trim()) return;
    setRecLoading(true);setRecError("");
    setView("recommendation");
    setRecommendation(null);
    try {
      const r = await recommend({
        data: {
          userRequest: userInput,
          exclude,
          books: books.map((b) => ({
            id: b.id, title: b.title, author: b.author, genre: b.genre, pages: b.pages,
            moods: b.moods, series_name: b.series_name, series_index: b.series_index, status: b.status,
            user_rating: b.user_rating, user_review: b.user_review,
          })),
        },
      });
      setRecommendation(r);
    } catch {setRecommendation({options:[],reasoning:"No se pudo consultar el Oráculo. Inténtalo otra vez.",errorType:"GENERIC"});
    } finally {
      setRecLoading(false);
    }
  };

  const recTitles = (r: RecommendationResult | null) =>
    (r?.options ?? []).map((o) => {
      const b = o.bookId ? books.find((x) => x.id === o.bookId) : null;
      return b ? `${b.title} · ${b.author}` : `${o.external?.title ?? ""} · ${o.external?.author ?? ""}`;
    });
  const [seenRecs, setSeenRecs] = useState<string[]>([]);
  const askAgain = () => {
    const all = [...seenRecs, ...recTitles(recommendation)].slice(-30);
    setSeenRecs(all);
    void askOracle(all);
  };
  const chooseRec = async (rec: RecommendationOption) => {
    if (savingRec) return;
    setSavingRec(true); setRecError("");
    try {
      const existing = rec.bookId
        ? books.find((b) => b.id === rec.bookId)
        : books.find((b) => rec.external && b.title === rec.external.title && b.author === rec.external.author);
      if (existing) {
        if (existing.status !== "READING") {
          const { error } = await supabase.from("books").update({ status: "READING", started_reading_at: new Date().toISOString() }).eq("id", existing.id);
          if (error) throw error;
        }
      } else if (rec.external) {
        const { data: u } = await getSessionUser();
        if (!u.user) throw Error();
        const { error } = await supabase.from("books").insert({
          user_id: u.user.id, title: rec.external.title, author: rec.external.author || "Autor desconocido",
          genre: rec.external.genre || "Literatura", pages: rec.external.pages || 0, moods: rec.external.moods || [],
          description: rec.external.description || "", series_name: rec.external.series_name ?? null,
          series_index: rec.external.series_index ?? null, cover_url: rec.external.cover_url ?? null,
          status: "READING", started_reading_at: new Date().toISOString(),
        });
        if (error) throw error;
      }
      await refreshAll();
      setView("library"); setRecommendation(null); setSeenRecs([]);
    } catch { setRecError("No se pudo empezar este libro. Inténtalo otra vez."); }
    finally { setSavingRec(false); }
  };

  const acceptExternal = async (rec:RecommendationOption) => {
    if (!rec.external || savingRec) return;
    setSavingRec(true);setRecError("");
    try {
    const { data: u } = await getSessionUser();
    if (!u.user) return;
      const { error } = await supabase.from("books").insert({
      user_id: u.user.id,
      title: rec.external.title,
      author: rec.external.author || "Autor desconocido",
      genre: rec.external.genre || "Literatura",
      pages: rec.external.pages || 0,
      moods: rec.external.moods || [],
      description: rec.external.description || "",
      series_name: rec.external.series_name??null,
      series_index: rec.external.series_index??null,
      cover_url: rec.external.cover_url ?? null,
      status: "TBR",
    });
      if (error) throw error;
      await refreshBooks();
    } catch {setRecError("No se pudo añadir el libro. Inténtalo otra vez.");}
    finally {setSavingRec(false);}
  };

  if (loading) {
    return <div role="status" className="min-h-screen flex items-center justify-center"><Loader2 aria-hidden="true" className="w-6 h-6 animate-spin text-accent" /><span className="sr-only">Cargando tu biblioteca…</span></div>;
  }

  return (
    <div className="koa-library">
      <main className="space-y-5">
        <PageTitle eyebrow="Tu refugio lector" title="Mi biblioteca" actions={<><button className="koa-secondary" onClick={()=>setImportOpen(true)}>Importar Goodreads</button><button className="koa-gold" onClick={()=>setIsAdding(true)}>Escanear / Añadir libro</button></>}>Tus historias, tus pausas y todo lo que está por venir.</PageTitle>
        <div className="flex gap-4 text-xs text-muted-foreground"><Link to="/onboarding" className="underline">Mis preferencias</Link><button onClick={()=>setShowFeedback(true)} className="underline">Sugerencias y ayuda</button>{isAdmin&&<Link to="/admin">Administración</Link>}</div>
        {actionError&&!isAdding&&<p role="alert" className="koa-error">{actionError}</p>}
        {guide?<ReaderWelcome books={books} add={()=>setIsAdding(true)} importCsv={()=>setImportOpen(true)} start={b=>updateStatus(b,"READING")} progress={b=>{setEditingSession(undefined);setUpdatingProgressId(b.id);}} oracle={()=>{void navigate({to:"/discover"});}} finish={finishGuide}/>:<button className="text-sm underline" onClick={()=>setGuide(true)}>Ver guía de primeros pasos</button>}
        {guideError&&<p role="alert">{guideError}</p>}
        {/* Stats strip */}
        <section className="grid grid-cols-3 gap-3 sm:gap-6">
          <StatCard icon={Library} label="En tu estantería" value={String(books.length)} />
          <StatCard icon={CheckCircle2} label={readingGoal===null?`Leídos ${year}`:`Meta ${year}`} value={readingGoal===null?String(finishedInYear(completed,year)):`${finishedInYear(completed,year)}/${readingGoal}`}
            extra={
              editingGoal ? (
                <div className="flex items-center gap-1 mt-1">
                  <input type="number" inputMode="numeric" aria-label="Meta de libros del año" name="reading-goal" min={1} max={999} value={goalDraft} onChange={(e) => setGoalDraft(Math.min(999, Math.max(1, parseInt(e.target.value) || 1)))} className="w-14 bg-background border border-border px-1 py-0.5 text-xs rounded-xl" />
                  <button onClick={storeGoal} className="text-accent text-xs font-mono-label">Guardar meta</button>
                </div>
              ) : (
                <button disabled={!goalData} onClick={() => { if (readingGoal === null) { setAskGoal(true); return; } setGoalDraft(readingGoal); setEditingGoal(true); }} className="font-mono-label hover:text-accent transition-colors flex items-center gap-1 mt-1">
                  <Target className="w-3 h-3" /> {readingGoal===null?`Elegir meta ${year}`:"Editar meta"}
                </button>
              )
            }
          />
          <StatCard icon={Wind} label="Minutos registrados" value={String(sessions.reduce((n,s)=>n+(s.minutes??0),0))} />
        </section>

        {journalError ? <p role="alert">{journalError} <button onClick={refreshAll}>Reintentar</button></p> : <ReadingJournal books={books} sessions={sessions} completed={completed} edit={s=>{setEditingSession(s);setUpdatingProgressId(s.book_id);}}/>}
        <Link to="/discover" className="koa-message flex justify-between"><div><p className="koa-eyebrow">Tu próxima historia</p><h2>¿Cuál de tus pendientes va contigo hoy?</h2><p className="koa-muted mt-2">Cuéntale a Koa cómo estás y descubre tres opciones.</p></div><Sparkles className="text-primary shrink-0"/></Link>
        {/* Search + filter + add */}
        <section className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input type="search" name="library-search" aria-label="Buscar en tu biblioteca" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar título o autor…" className="koa-field pl-10" />
          </div>
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <select aria-label="Filtrar por género" name="genre" value={filterGenre} onChange={(e) => setFilterGenre(e.target.value)} className="koa-field pl-10 pr-8 appearance-none">
              {genres.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
        </section>

        <nav aria-label="Filtrar estantería" className="flex flex-wrap gap-2">
          <button className={`koa-chip ${statusFilter==="ALL"?"active":""}`} aria-pressed={statusFilter==="ALL"} onClick={()=>setStatusFilter("ALL")}>Todos · {books.length}</button>
          {STATUS_ORDER.map(status=><button key={status} className={`koa-chip ${statusFilter===status?"active":""}`} aria-pressed={statusFilter===status} onClick={()=>setStatusFilter(status)}>{STATUS_LABEL[status]} · {books.filter(b=>b.status===status).length}</button>)}
          <button className={`koa-chip ${statusFilter==="WISH"?"active":""}`} aria-pressed={statusFilter==="WISH"} onClick={()=>setStatusFilter("WISH")}>Deseos</button>
          <button className="koa-chip ml-auto" onClick={()=>setGrid(!grid)}>{grid?"Vista lista":"Vista cuadrícula"}</button>
        </nav>
        {statusFilter==="WISH"&&<Wishlist books={books} refresh={async()=>{await refreshAll();}}/>}
        {statusFilter!=="WISH"&&books.length>0&&!filtered.some(b=>statusFilter==="ALL"||b.status===statusFilter)&&<p className="koa-empty">No hay libros con estos filtros.</p>}
        {/* Sections */}
        {STATUS_ORDER.map((status) => {
          const list = statusFilter==="WISH"||(statusFilter!=="ALL"&&statusFilter!==status)?[]:grouped[status];
          if (!list.length) return null;
          return (
            <section key={status} id={`shelf-${status}`} className="scroll-mt-4">
              <h2 className="text-xl mb-3 flex items-center gap-2">
                {STATUS_LABEL[status]}
                <span className="koa-count-pill">{list.length}</span>
              </h2>
              <div className={`grid gap-3 ${grid?"sm:grid-cols-2 xl:grid-cols-3":"grid-cols-1"}`}>
                {list.map((b) => (
                  <BookRow
                    key={b.id}
                    book={b}
                    onStartProgress={() => {setEditingSession(undefined);setUpdatingProgressId(b.id);}}
                    onStatus={(s) => updateStatus(b, s)}
                    onEdit={() => setEditingBook(b)}
                    onDelete={() => removeBook(b.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}

        {!books.length && !guide && (
          <div className="border border-dashed border-border rounded-xl p-12 text-center">
            <BookMarked className="w-8 h-8 mx-auto text-muted-foreground mb-3" />
            <h3 className="font-serif text-xl font-bold">Tu estantería está vacía</h3>
            <p className="text-sm text-muted-foreground mt-2">Añade tu primer libro para que el Oráculo empiece a conocer tu gusto.</p>
            <button onClick={() => setIsAdding(true)} className="mt-5 inline-flex items-center gap-2 koa-button px-5 py-2.5 rounded-xl font-mono-label">
              <Plus className="w-3.5 h-3.5" /> Añadir libro
            </button>
          </div>
        )}
      </main>

      {importOpen && <Modal onClose={()=>{if(!importBusy)setImportOpen(false);}}><GoodreadsImport books={books} refresh={async()=>{await refreshAll();}} onBusy={setImportBusy}/></Modal>}
      {/* Add book modal */}
      <AnimatePresence>
        {isAdding && (
          <Modal onClose={() => !enriching && setIsAdding(false)}>
            <h2 className="text-3xl mb-1">Añadir un libro</h2>
            <p className="text-xs text-muted-foreground italic mb-5">El Oráculo enriquecerá automáticamente con género, sinopsis y portada.</p>
            <IsbnEntry books={books} saved={async()=>{await refreshBooks();}} onAdded={(id)=>{setIsAdding(false);void navigate({to:"/books/$bookId",params:{bookId:id}});}}/>
            <form onSubmit={handleQuickAdd} className="space-y-3">
              <div>
                <label htmlFor="quick-title" className="font-mono-label block mb-1">Título</label>
                <input id="quick-title" name="title" required className="koa-field" />
              </div>
              <div>
                <label htmlFor="quick-author" className="font-mono-label block mb-1">Autor (opcional)</label>
                <input id="quick-author" name="author" className="koa-field" />
              </div>
              <div>
                <label htmlFor="quick-status" className="font-mono-label block mb-1">Estado</label>
                <select id="quick-status" value={addStatus} onChange={(e)=>setAddStatus(e.target.value as typeof addStatus)} className="koa-field">
                  <option value="TBR">Por leer</option>
                  <option value="READING">Leyendo</option>
                  <option value="READ">Ya lo leí</option>
                </select>
              </div>
              {addStatus === "READ" && (
                <div>
                  <label htmlFor="quick-read-day" className="font-mono-label block mb-1">¿Cuándo lo terminaste?</label>
                  <DateField id="quick-read-day" value={addDay} onChange={setAddDay} />
                </div>
              )}
              <div className="flex gap-3 pt-3">
                <button type="button" onClick={() => setIsAdding(false)} disabled={enriching} className="flex-1 border border-border py-3 font-mono-label rounded-xl hover:bg-muted">Cancelar</button>
                <button type="submit" disabled={enriching} className="flex-1 koa-button py-3 font-mono-label rounded-xl flex items-center justify-center gap-2">
                  {enriching ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Enriqueciendo…</> : <><Sparkles className="w-3.5 h-3.5" /> Añadir</>}
                </button>
              </div>
              {actionError && <p role="alert" className="text-xs text-destructive">{actionError}</p>}
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* Recommendation modal */}
      <AnimatePresence>
        {view === "recommendation" && (
          <Modal onClose={() => { setView("library"); setRecommendation(null); }}>
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-accent" />
              <span className="font-mono-label">El Oráculo sugiere</span>
            </div>
            {recLoading ? (
              <div className="py-12 flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-accent" />
                <p className="text-sm text-muted-foreground italic font-serif">Consultando el archivo…</p>
              </div>
            ) : recommendation?.errorType ? (
              <div className="py-6">
                <AlertCircle className="w-5 h-5 text-destructive mb-2" />
                <p className="font-serif">{recommendation.reasoning}</p>
                <button type="button" onClick={askAgain} className="mt-4 underline text-sm">Intentar con otras sugerencias</button>
              </div>
            ) : recommendation ? (
              <div className="space-y-6"><h2 className="text-3xl">Tres libros para ti</h2>{recommendation.options.map(o=><RecommendationView key={o.bookId??o.external?.title+"|"+o.external?.author} rec={o} books={books} onAccept={()=>acceptExternal(o)} onChoose={()=>chooseRec(o)} saving={savingRec}/>)}{recError&&<p role="alert">{recError}</p>}<button type="button" onClick={askAgain} disabled={recLoading||savingRec} className="w-full border border-border py-3 font-mono-label rounded-xl hover:bg-muted flex items-center justify-center gap-2"><Sparkles className="w-3.5 h-3.5" /> Dame otras sugerencias</button></div>
            ) : null}
          </Modal>
        )}
      </AnimatePresence>

      {books.filter(b=>b.id===updatingProgressId).map(b=><Modal key={b.id} onClose={()=>setUpdatingProgressId(null)}><SessionForm book={b} entry={editingSession} onSaved={()=>sessionSaved(b)} onClose={()=>setUpdatingProgressId(null)}/></Modal>)}
      {finishing && <FinishModal book={finishing} onClose={()=>setFinishing(null)} onConfirm={async(day)=>{await markRead(finishing,day);setFinishing(null);setReviewing(finishing);}}/>}
      {reviewing && <FinishedReview key={reviewing.id} book={reviewing} onClose={()=>setReviewing(null)} onSaved={async()=>{await refreshBooks();}}/>}
      {askGoal && goalData && <GoalDialog year={year} previous={goalData.goals.find(g=>g.year===year-1)?.goal??null} userId={goalData.userId} onClose={()=>setAskGoal(false)}/>}
      {/* Edit modal */}
      {editingBook && <EditBookModal books={books} refresh={async()=>{await refreshBooks();}} book={editingBook} onClose={() => setEditingBook(null)} onSave={saveEdit} />}

      {/* Feedback modal */}
      <AnimatePresence>
        {showFeedback && <FeedbackModal email={userEmail} onClose={() => setShowFeedback(false)} />}
      </AnimatePresence>
    </div>
  );
}

/* ------------ Sub-components ------------ */
function StatCard({ icon: Icon, label, value, extra }: { icon: LucideIcon; label: string; value: string; extra?: React.ReactNode }) {
  return (
    <div className="koa-card !p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-3.5 h-3.5 text-accent" />
        <span className="font-mono-label truncate">{label}</span>
      </div>
      <div className="font-display text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
      {extra}
    </div>
  );
}

function Modal({children,onClose}:{children:React.ReactNode;onClose:()=>void}){return <KoaModal title="Tu biblioteca" onClose={onClose}>{children}</KoaModal>;}

function FinishModal({ book, onClose, onConfirm }: { book: Book; onClose: () => void; onConfirm: (day: string) => Promise<void> }) {
  const [day, setDay] = useState(localDay());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <KoaModal title="Marcar como leído" onClose={() => { if (!busy) onClose(); }}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setError("");
        try { await onConfirm(day); } catch (err) { setError(userError(err)); setBusy(false); }
      }}>
        <p><strong>{book.title}</strong> · {book.author}</p>
        <div>
          <label htmlFor="finish-day" className="font-mono-label block mb-1">¿Cuándo lo terminaste?</label>
          <DateField id="finish-day" value={day} onChange={setDay} />
          {day !== localDay() && <p className="koa-muted text-sm mt-2">Una fecha pasada queda en tu historial, pero no suma a la racha de hoy.</p>}
        </div>
        {error && <p role="alert" className="koa-error">{error}</p>}
        <div className="flex gap-3">
          <button type="button" className="koa-secondary flex-1" disabled={busy} onClick={onClose}>Cancelar</button>
          <button className="koa-button flex-1" disabled={busy || !day}>{busy ? "Guardando…" : "Guardar como leído"}</button>
        </div>
      </form>
    </KoaModal>
  );
}

function BookRow({
  book, onStartProgress, onStatus, onEdit, onDelete,
}: {
  book: Book;
  onStartProgress: () => void;
  onStatus: (s: BookStatus) => void; onEdit: () => void; onDelete: () => void;
}) {
  const pct = book.pages > 0 ? Math.min(100, Math.round((book.current_page / book.pages) * 100)) : 0;

  return (
    <div className="koa-card koa-book-card">
      <BookCover book={book} className="w-16 h-24 text-xs" />
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link to="/books/$bookId" params={{bookId:book.id}}><h3 className="font-bold leading-tight break-words line-clamp-3">{book.title}</h3></Link>
            <p className="text-xs text-muted-foreground truncate">{book.author}</p>
            {book.series_name && (
              <p className="text-[11px] text-accent font-mono uppercase tracking-wider mt-0.5">
                {book.series_name}{book.series_index ? ` · #${book.series_index}` : ""}
              </p>
            )}
          </div>
          <div className="flex gap-1 shrink-0">
            <button onClick={onEdit} className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground hover:text-foreground hover:bg-white/10" title="Editar" aria-label={`Editar ${book.title}`}><Edit aria-hidden="true" className="w-4 h-4" /></button>
            <button onClick={onDelete} className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground hover:text-destructive hover:bg-white/10" title="Eliminar" aria-label={`Eliminar ${book.title}`}><Trash2 aria-hidden="true" className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1 mt-2">
          <span className="text-[11px] bg-muted px-2.5 py-0.5 rounded-full">{book.genre}</span>
          {book.pages > 0 && <span className="text-[11px] bg-muted px-2.5 py-0.5 rounded-full">{book.pages} págs</span>}
          {book.moods?.slice(0, 2).map((m) => <span key={m} className="text-[11px] bg-accent/10 text-accent px-2.5 py-0.5 rounded-full">#{m}</span>)}
        </div>

        {book.status==="READING"&&<ReadingTrail size="sm" current={book.current_page} total={book.pages} className="mt-3"/>}
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {book.status==="READING"&&<Link to="/read" search={{book:book.id}} className="koa-button !min-h-9 !px-4 !py-1.5 text-xs">Continuar</Link>}
          {book.status==="READING"&&<button type="button" className="koa-secondary !min-h-9 !px-4 !py-1.5 text-xs" onClick={onStartProgress}>Actualizar progreso</button>}
          <label className="sr-only" htmlFor={`status-${book.id}`}>Estado de {book.title}</label>
          <select id={`status-${book.id}`} value={book.status} onChange={(e) => onStatus(e.target.value as BookStatus)} className="koa-status-select">
            {STATUS_ORDER.map((s) => <option key={s} value={s}>{book.status==="READ"&&s==="READING"?"Volver a leer":STATUS_LABEL[s]}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

function RecommendationView({ rec, books, onAccept, onChoose, saving }: { rec: RecommendationOption; books: Book[]; onAccept: () => void; onChoose: () => void; saving:boolean }) {
  const internal = rec.bookId ? books.find((b) => b.id === rec.bookId) : null;
  const ext = rec.external;
  const display = internal
    ? { title: internal.title, author: internal.author, cover_url: internal.cover_url }
    : ext
      ? { title: ext.title, author: ext.author, cover_url: ext.cover_url ?? null }
      : null;
  const saved=ext && books.some(b=>b.title===ext.title&&b.author===ext.author);
  const amazonUrl = display ? amazonWishlistUrl(display.title, display.author) : null;

  return (
    <div>
      <h3 className="text-3xl mb-4">
        {internal ? "De tu estantería" : ext ? "Una sugerencia externa" : "Sin coincidencias claras"}
      </h3>
      {display && (
        <div className="flex gap-4 mb-4">
          <BookCover book={{ title: display.title, author: display.author, cover_url: display.cover_url }} className="w-20 h-28 text-xs" />
          <div>
            <h4 className="font-serif font-bold text-lg">{display.title}</h4>
            <p className="text-sm text-muted-foreground">{display.author}</p>
            {ext?.series_name && <p className="text-[11px] text-accent font-mono uppercase tracking-wider mt-1">Saga · {ext.series_name}</p>}
          </div>
        </div>
      )}
      <p className="font-serif italic leading-relaxed text-sm border-l-2 border-accent pl-4">{rec.reasoning}</p>
      <div className="flex flex-col sm:flex-row gap-3 mt-6">
        {(internal || ext) && internal?.status !== "READING" && (
          <button disabled={saving} onClick={onChoose} className="flex-1 bg-primary text-primary-foreground py-3 font-mono-label rounded-xl flex items-center justify-center gap-2">
            <BookOpen className="w-3.5 h-3.5" /> Elijo este · empezar a leer
          </button>
        )}

        {amazonUrl && (
          <a href={amazonUrl} target="_blank" rel="noopener noreferrer" className="flex-1 bg-accent text-accent-foreground py-3 font-mono-label rounded-xl flex items-center justify-center gap-2">
            <ShoppingCart className="w-3.5 h-3.5" /> Lista de deseos Amazon
          </a>
        )}
        {ext && !internal && (
          <button disabled={saving||Boolean(saved)} onClick={onAccept} className="flex-1 koa-button py-3 font-mono-label rounded-xl flex items-center justify-center gap-2">
            <Plus className="w-3.5 h-3.5" /> {saved?"En tu estantería":"Añadir a mi TBR"}
          </button>
        )}
      </div>
    </div>
  );
}

function FeedbackModal({ email, onClose }: { email: string | null; onClose: () => void }) {
  const submit = useServerFn(submitFeedback);
  const [type, setType] = useState<"suggestion" | "bug" | "other">("suggestion");
  const [message, setMessage] = useState("");
  const [contactEmail, setContactEmail] = useState(email ?? "");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim().length < 5) return;
    setSending(true);
    setErr(null);
    try {
      await submit({ data: { type, message, email: contactEmail || undefined } });
      setSent(true);
    } catch (e: any) {
      setErr(e?.message || "No pude enviar tu mensaje");
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="flex items-center gap-2 mb-2">
        <MessageSquare className="w-4 h-4 text-accent" />
        <span className="font-mono-label">Sugerencias y errores</span>
      </div>
      <h2 className="text-3xl mb-2">Cuéntame qué mejorar</h2>
      <p className="text-xs text-muted-foreground italic mb-5">Lo recibo directamente en mi portal de admin. Lo leo todo.</p>
      {sent ? (
        <div className="py-8 text-center space-y-3">
          <CheckCircle2 className="w-8 h-8 text-accent mx-auto" />
          <p className="font-serif">¡Gracias! Tu mensaje llegó al estudio.</p>
          <button onClick={onClose} className="mt-3 koa-button px-5 py-2.5 font-mono-label rounded-xl">Cerrar</button>
        </div>
      ) : (
        <form onSubmit={send} className="space-y-3">
          <div>
            <p id="feedback-type" className="font-mono-label block mb-1">Tipo</p>
            <div className="flex gap-2" role="group" aria-labelledby="feedback-type">
              {(["suggestion", "bug", "other"] as const).map((t) => (
                <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t} className={`text-xs font-mono-label px-3 py-2 rounded-xl border ${type === t ? "bg-[var(--indigo-deep)] text-white border-foreground" : "border-border hover:bg-muted"}`}>
                  {t === "suggestion" ? "Sugerencia" : t === "bug" ? "Error" : "Otro"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="feedback-message" className="font-mono-label block mb-1">Mensaje</label>
            <textarea id="feedback-message" required minLength={5} value={message} onChange={(e) => setMessage(e.target.value)} rows={5} className="koa-field" />
          </div>
          <div>
            <label htmlFor="feedback-email" className="font-mono-label block mb-1">Correo de contacto (opcional)</label>
            <input id="feedback-email" name="email" autoComplete="email" spellCheck={false} type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="koa-field" />
          </div>
          {err && <p role="alert" className="text-xs text-destructive">{err}</p>}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={sending} className="flex-1 border border-border py-3 font-mono-label rounded-xl hover:bg-muted">Cancelar</button>
            <button type="submit" disabled={sending || message.trim().length < 5} className="flex-1 koa-button py-3 font-mono-label rounded-xl flex items-center justify-center gap-2">
              {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MessageSquare className="w-3.5 h-3.5" />} Enviar
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}