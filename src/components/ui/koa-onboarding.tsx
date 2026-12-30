/**
 * Onboarding lector de Lee con Koa.
 * Adaptado de «Cue Foundations · Pixel-Perfect Shop Onboarding» (cue207): misma tarjeta de
 * cuatro pasos con barra de progreso, tarjetas pixel, selector de etiquetas y resultado final,
 * pero con contenido de lectura y el tema de Koa (vidrio oscuro, lavanda, ámbar y menta).
 *   1 · ¿Qué te gusta leer?          géneros con tarjetas pixel, selección múltiple (mínimo uno)
 *   2 · Temas y atmósferas            etiquetas: Enter / coma para añadir, × o doble Retroceso para quitar, 3–12
 *   3 · Tu ritmo                       un ritmo de lectura (gentle / weekend / flexible)
 *   4 · Tu primera selección           libros verificados del catálogo, con «Quiero leerlo»
 */
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type Pace = "gentle" | "weekend" | "flexible";
export type OnboardingPick = {
  label: string;
  book: { catalog_id: string; title: string; author: string; cover_url: string | null; description: string };
};
export type OnboardingResult = { genres: string[]; themes: string[]; pace: Pace };
export type OnboardingDestination = "/discover" | "/library";

type Props = {
  defaultValues?: Partial<OnboardingResult>;
  loadPicks: (genres: string[], themes: string[]) => Promise<OnboardingPick[]>;
  saveWish: (pick: OnboardingPick) => Promise<void>;
  onFinish: (result: OnboardingResult, destination: OnboardingDestination) => void;
  onSkip: () => void;
  busy?: boolean;
  error?: string;
};

const COPY: Record<number, [string, string]> = {
  1: ["¿Qué te gusta leer?", "Elige los géneros que te llaman. Koa afinará cada sugerencia con ellos."],
  2: ["Temas y atmósferas", "Escribe un tema o toca uno de abajo. Cuantos más añadas, mejor te conoce Koa."],
  3: ["¿Qué ritmo va contigo?", "Tu racha cuenta al guardar un avance o terminar un libro. Descansar un día no borra nada."],
  4: ["Tu primera selección", "Libros reales del catálogo, elegidos con tus gustos. Guarda los que quieras leer."],
};
const MAXT = 12;
const MINT = 3;
export const GENRES: { n: string; d: string; c: string; px: string[] }[] = [
  { n: "Fantasía", d: "Mundos imaginados", c: "oklch(0.83 0.14 75 / 0.16)", px: [".....AA.....", ".....AA.....", "....AAAA....", "AAAAAAAAAAAA", ".AAAAAAAAAA.", "..AAAAAAAA..", "...AAAAAA...", "..AAAAAAAA..", "..AAA..AAA..", ".AAA....AAA.", ".AA......AA.", "............"] },
  { n: "Misterio", d: "Pistas e intriga", c: "oklch(0.71 0.15 278 / 0.18)", px: ["...DDDD.....", "..DLLLLD....", ".DLWLLLLD...", ".DLWLLLLD...", ".DLLLLLLD...", ".DLLLLLLD...", "..DLLLLD....", "...DDDDBB...", "........BB..", ".........BB.", "..........BB", "............"] },
  { n: "Romance", d: "Historias de amor", c: "oklch(0.72 0.17 350 / 0.16)", px: ["............", "..PPP..PPP..", ".PPPPPPPPPP.", ".PWPPPPPPPP.", ".PPPPPPPPPP.", ".PPPPPPPPPP.", "..PPPPPPPP..", "...PPPPPP...", "....PPPP....", ".....PP.....", "............", "............"] },
  { n: "Ciencia ficción", d: "Futuros posibles", c: "oklch(0.8 0.13 180 / 0.14)", px: [".....WW.....", "....WLLW....", "....WLLW....", "....WIIW....", "....WLLW....", "...WWLLWW...", "..IWWWWWWI..", "..I.WWWW.I..", ".....AA.....", "....AAAA....", ".....AA.....", "............"] },
  { n: "Historia", d: "Otras épocas", c: "oklch(0.71 0.15 278 / 0.14)", px: ["............", ".L.L....L.L.", ".LLL....LLL.", ".LLL.LL.LLL.", ".LLLLLLLLLL.", ".LLLLLLLLLL.", ".LLLDDDDLLL.", ".LLLDDDDLLL.", ".LLLDDDDLLL.", "MMMMMMMMMMMM", "............", "............"] },
  { n: "Humor", d: "Para reír", c: "oklch(0.83 0.14 75 / 0.13)", px: ["...AAAAAA...", "..AAAAAAAA..", ".AAAAAAAAAA.", ".AADAAAADAA.", ".AAAAAAAAAA.", ".AAAAAAAAAA.", ".ADAAAAAADA.", ".AADDDDDDAA.", "..AAAAAAAA..", "...AAAAAA...", "............", "............"] },
  { n: "Poesía", d: "Palabras que quedan", c: "oklch(0.72 0.17 350 / 0.12)", px: ["..........L.", ".........LL.", "........LLL.", ".......LLLL.", "......LLLL..", ".....LLLL...", "....LLLL....", "...LLLL.....", "..LLL.......", "..D.........", ".D..........", "D..........."] },
  { n: "Aprender algo nuevo", d: "Ensayo y divulgación", c: "oklch(0.8 0.13 180 / 0.12)", px: ["....AAAA....", "...AWAAAA...", "..AWAAAAAA..", "..AAAAAAAA..", "..AAAAAAAA..", "...AAAAAA...", "....AAAA....", "....LLLL....", "....DDDD....", "....LLLL....", ".....DD.....", "............"] },
];
const PAL: Record<string, string> = { A: "#f5c45e", L: "#b7b2ff", I: "#5b4be0", W: "#f4f1ff", D: "#2a2550", B: "#8a5a3c", P: "#f07aa8", M: "#5fd3c0" };
const SUGG = ["Novela corta", "Clásicos", "Thriller", "Realismo mágico", "Autoras latinoamericanas", "Cozy", "Distopía", "Terror", "Juvenil", "Viajes", "Ensayo", "Crecimiento personal"];
const PACES: { v: Pace; t: string; d: string; px: string[] }[] = [
  { v: "gentle", t: "Un ratito cada día", d: "10 a 15 minutos, sin prisa.", px: ["....AAAA....", "...A....A...", "..A..A...A..", ".A...A....A.", ".A...A....A.", ".A...AAA..A.", ".A........A.", ".A........A.", "..A......A..", "...A....A...", "....AAAA....", "............"] },
  { v: "weekend", t: "Perderme entre páginas", d: "Una lectura larga cuando tenga tiempo.", px: ["............", ".LLLLL.LLLLL", ".LWWWL.LWWWL", ".LWWWL.LWWWL", ".LWWWL.LWWWL", ".LWWWL.LWWWL", ".LWWWL.LWWWL", ".LWWWLLLWWWL", ".LLLLLLLLLLL", "......II....", "............", "............"] },
  { v: "flexible", t: "A mi propio ritmo", d: "Leer cuando me apetezca.", px: ["............", "...MM.......", "..M..M......", ".M....M....M", "M......M..M.", "........MM..", "............", "...AA.......", "..A..A......", ".A....A....A", "A......A..A.", "........AA.."] },
];

const Pixel = ({ rows }: { rows: string[] }) => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    {rows.flatMap((row, y) => [...row].map((ch, x) => (PAL[ch] ? <rect key={`${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={PAL[ch]} /> : null)))}
  </svg>
);
const X = () => (
  <svg width="9" height="9" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="m2 2 8 8M10 2l-8 8" />
  </svg>
);

const CSS = `.ko, .ko *{box-sizing:border-box;}
.ko{display:flex;justify-content:center;width:100%;color:var(--foreground);--line:var(--glass-edge);--soft:oklch(0.2 0.058 280 / .75);--sel:var(--lavender-soft);--muted2:var(--muted-foreground);}
.ko button,.ko input{font:inherit;color:inherit;}
.ko .card{width:min(100%,480px);border-radius:30px;padding:26px 26px 20px;background:linear-gradient(170deg,oklch(0.29 0.075 281 / .78),oklch(0.21 0.06 280 / .82));border:1px solid var(--line);box-shadow:var(--glass-shine),var(--shadow-float);backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);overflow:hidden;}
.ko .steps{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;}
.ko .steps button{height:6px;padding:0;border:0;background-clip:content-box;border-radius:99px;background:oklch(1 0 0 / .1);position:relative;overflow:hidden;cursor:pointer;}
.ko .steps button:disabled{cursor:default;opacity:1;}
.ko .steps button::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(90deg,var(--primary),var(--accent));transform:scaleX(var(--f,0));transform-origin:left;transition:transform .5s cubic-bezier(.3,.8,.3,1);}
.ko .top{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:11px;color:var(--muted2);}
.ko .top b{font-weight:600;color:var(--foreground);}
.ko .count{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:99px;background:var(--soft);border:1px solid var(--line);font-size:11px;font-weight:600;}
.ko .count.bump{animation:ko-bump .35s cubic-bezier(.3,1.6,.5,1);}
@keyframes ko-bump{50%{transform:scale(1.18);}}
.ko .badge{display:flex;width:fit-content;align-items:center;gap:6px;margin:22px auto 0;padding:5px 11px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--primary);background:oklch(0.71 0.15 278 / .1);border:1px solid oklch(0.71 0.15 278 / .22);}
.ko .badge img{width:18px;height:18px;border-radius:99px;}
.ko h1{margin:14px 0 8px;text-align:center;font-family:var(--font-display);font-size:30px;font-weight:500;letter-spacing:-.045em;line-height:1.05;}
.ko .sub{margin:0 auto;max-width:360px;text-align:center;font-size:14px;line-height:1.5;color:var(--muted2);}
.ko .stage{position:relative;margin-top:20px;min-height:300px;}
.ko .pane{display:none;}
.ko .pane.on{display:block;animation:ko-inR .35s cubic-bezier(.2,.8,.2,1);}
.ko .stage.back .pane.on{animation-name:ko-inL;}
@keyframes ko-inR{from{opacity:0;transform:translateX(26px);}}
@keyframes ko-inL{from{opacity:0;transform:translateX(-26px);}}
.ko .lbl{display:flex;align-items:baseline;justify-content:space-between;margin:0 0 8px;font-size:13.5px;font-weight:600;}
.ko .lbl span{color:var(--muted2);font-weight:400;margin-left:3px;}
.ko .lbl .cnt{font-size:12px;font-variant-numeric:tabular-nums;}
.ko .lbl .cnt.full{color:var(--accent);font-weight:600;}
.ko .hint{min-height:16px;margin-top:6px;font-size:11.5px;color:var(--muted2);}
.ko .who{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.ko .who button{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:14px;padding:13px;border:1px solid var(--line);border-radius:18px;background:var(--soft);cursor:pointer;text-align:left;transition:border-color .15s,transform .12s,background-color .15s,box-shadow .15s;}
.ko .who button:hover{background:oklch(0.26 0.068 281 / .85);}
.ko .who button:active{transform:scale(.98);}
.ko .who button[aria-pressed=true],.ko .who button[aria-checked=true]{background:oklch(0.3 0.09 281 / .9);border-color:var(--primary);box-shadow:0 0 0 1px var(--primary),0 10px 26px -14px oklch(0.71 0.15 278 / .9);}
.ko .who .ic{width:44px;height:44px;border-radius:13px;display:grid;place-items:center;flex-shrink:0;}
.ko .who .ic svg{width:32px;height:32px;shape-rendering:crispEdges;transition:transform .25s cubic-bezier(.3,1.6,.5,1);}
.ko .who button:hover .ic svg,.ko .who button[aria-pressed=true] .ic svg,.ko .who button[aria-checked=true] .ic svg{transform:translateY(-2px) rotate(-4deg);}
.ko .who b{display:block;font-size:14px;font-weight:600;line-height:1.2;}
.ko .who small{display:block;margin-top:2px;font-size:11.5px;color:var(--muted2);}
.ko .who button::after{content:'';position:absolute;top:12px;right:12px;width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1.5px oklch(1 0 0 / .25);transition:background-color .15s,box-shadow .15s;}
.ko .who button[aria-pressed=true]::after,.ko .who button[aria-checked=true]::after{background:var(--sel) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='m3 6.2 2 2 4-4.4' fill='none' stroke='%231d1a3d' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 12px no-repeat;box-shadow:none;}
.ko .pace{grid-template-columns:1fr;}
.ko .pace button{flex-direction:row;align-items:center;gap:14px;padding-right:40px;}
.ko .tags{display:flex;flex-wrap:wrap;gap:6px;min-height:108px;padding:9px;border-radius:16px;background:oklch(0.17 0.055 280 / .7);border:1px solid var(--line);cursor:text;align-content:flex-start;transition:box-shadow .2s,border-color .2s;}
.ko .tags:focus-within{border-color:oklch(0.71 0.15 278 / .6);box-shadow:0 0 0 4px oklch(0.71 0.15 278 / .14);}
.ko .tag{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 6px 0 11px;border-radius:99px;background:oklch(0.71 0.15 278 / .2);color:var(--foreground);font-size:12.5px;animation:ko-tagIn .22s cubic-bezier(.3,1.4,.5,1) both;}
.ko .tag button{width:22px;height:22px;padding:0;border:0;border-radius:99px;background:none;display:grid;place-items:center;cursor:pointer;opacity:.75;}
.ko .tag button:hover{opacity:1;background:oklch(1 0 0 / .12);}
.ko .tag.pending{box-shadow:0 0 0 1.5px var(--accent);}
@keyframes ko-tagIn{from{opacity:0;transform:scale(.8);}}
.ko .tags input{flex:1;min-width:120px;height:28px;border:0;outline:0;background:none;font-size:12.5px;padding:0 4px;}
.ko .tags input::placeholder{color:var(--muted2);}
.ko .sg-l{margin:12px 0 7px;font-size:12px;color:var(--muted2);}
.ko .suggs{display:flex;flex-wrap:wrap;gap:6px;}
.ko .sg{height:30px;padding:0 11px;border:1px solid var(--line);border-radius:99px;background:var(--soft);font-size:12.5px;cursor:pointer;transition:background-color .15s,transform .12s;}
.ko .sg:hover{background:oklch(0.28 0.07 281 / .9);}
.ko .sg:active{transform:scale(.95);}
.ko .sg:disabled{opacity:.45;cursor:default;}
.ko .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.ko .prod{position:relative;border-radius:18px;background:var(--soft);border:1px solid var(--line);padding:8px;animation:ko-tagIn .35s cubic-bezier(.3,1.3,.5,1) both;}
.ko .prod .art{aspect-ratio:1.25;border-radius:12px;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,oklch(0.47 0.21 279 / .5),oklch(0.18 0.05 280));overflow:hidden;}
.ko .prod .art img{height:88%;width:auto;border-radius:4px;box-shadow:0 10px 20px -8px #000a;transition:transform .3s cubic-bezier(.3,1.4,.5,1);}
.ko .prod:hover .art img{transform:scale(1.05) rotate(-3deg);}
.ko .prod b{display:block;margin:8px 2px 0;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ko .prod small{display:block;margin:1px 2px 2px;font-size:11px;color:var(--muted2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ko .heart{position:absolute;top:14px;right:14px;width:30px;height:30px;border:0;border-radius:50%;background:oklch(0.15 0.05 280 / .75);display:grid;place-items:center;cursor:pointer;transition:transform .15s;}
.ko .heart:active{transform:scale(.85);}
.ko .heart svg path{transition:fill .2s,stroke .2s;}
.ko .heart[aria-pressed=true] svg path{fill:#f07aa8;stroke:#f07aa8;}
.ko .match{position:absolute;left:14px;top:14px;max-width:calc(100% - 64px);height:20px;padding:0 8px;border-radius:99px;background:oklch(0.15 0.05 280 / .8);font-size:10px;font-weight:700;line-height:20px;color:var(--accent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.ko .skeleton{border-radius:18px;height:190px;background:linear-gradient(100deg,var(--soft) 30%,oklch(0.3 0.07 281 / .6) 50%,var(--soft) 70%);background-size:300% 100%;animation:ko-shine 1.4s linear infinite;}
@keyframes ko-shine{to{background-position:-150% 0;}}
.ko .foot{display:flex;justify-content:space-between;gap:10px;margin-top:18px;padding-top:18px;border-top:1px solid var(--line);}
.ko .btn{height:44px;padding:0 18px;border-radius:99px;border:1px solid var(--line);background:var(--soft);font-size:14px;font-weight:600;cursor:pointer;transition:background-color .15s,transform .12s,opacity .2s;}
.ko .btn:hover{background:oklch(0.28 0.07 281 / .9);}
.ko .btn:active{transform:scale(.97);}
.ko .btn.dark{background:var(--sel);color:oklch(0.2 0.07 280);border-color:transparent;box-shadow:0 10px 30px -12px oklch(0.71 0.15 278 / .7);}
.ko .btn.dark:hover{background:white;}
.ko .btn:disabled{opacity:.4;cursor:default;transform:none;}
.ko .more{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin-top:14px;font-size:12.5px;color:var(--muted2);}
.ko .more button{background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px;}
.ko .more button:hover{color:var(--foreground);}
.ko .err{margin-top:10px;padding:10px 12px;border-radius:12px;font-size:12.5px;color:var(--destructive);border:1px solid oklch(0.8 0.12 22 / .4);}
.ko .btn:focus-visible,.ko .sg:focus-visible,.ko .who button:focus-visible,.ko .heart:focus-visible,.ko .tag button:focus-visible,.ko .steps button:focus-visible,.ko .more button:focus-visible{outline:2px solid var(--primary);outline-offset:2px;}
@media (max-width:420px){.ko .card{padding:22px 16px 18px;border-radius:24px;}.ko h1{font-size:25px;}.ko .who{gap:8px;}.ko .who button{padding:11px;}}
@media (prefers-reduced-motion:reduce){.ko,.ko *,.ko *::before,.ko *::after{animation:none !important;transition:none !important;}}`;

export default function KoaOnboarding({ defaultValues, loadPicks, saveWish, onFinish, onSkip, busy = false, error = "" }: Props) {
  const [step, setStep] = useState(1);
  const [dir, setDir] = useState(1);
  const [genres, setGenres] = useState<string[]>(defaultValues?.genres ?? []);
  const [themes, setThemes] = useState<string[]>(defaultValues?.themes ?? []);
  const [pace, setPace] = useState<Pace>(defaultValues?.pace ?? "flexible");
  const [draft, setDraft] = useState("");
  const [hint, setHint] = useState("");
  const [pendingDel, setPendingDel] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);
  const [picks, setPicks] = useState<OnboardingPick[] | null>(null);
  const [picksError, setPicksError] = useState("");
  const [picksKey, setPicksKey] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [saving, setSaving] = useState<string | null>(null);
  const [bump, setBump] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  // Al volver con preferencias guardadas, arranca con ellas.
  useEffect(() => {
    if (defaultValues?.genres) setGenres(defaultValues.genres);
    if (defaultValues?.themes) setThemes(defaultValues.themes);
    if (defaultValues?.pace) setPace(defaultValues.pace);
  }, [defaultValues?.genres, defaultValues?.themes, defaultValues?.pace]);
  useEffect(() => {
    if (!bump || !countRef.current) return;
    const c = countRef.current;
    c.classList.remove("bump");
    void c.offsetWidth;
    c.classList.add("bump");
  }, [bump]);
  // Pide la selección al llegar al paso 4 (y otra vez solo si cambiaron los gustos).
  useEffect(() => {
    if (step !== 4) return;
    const key = JSON.stringify([genres, themes]);
    if (key === picksKey) return;
    setPicksKey(key);
    setPicks(null);
    setPicksError("");
    loadPicks(genres, themes)
      .then(setPicks)
      .catch(() => setPicksError("No pudimos reunir tu selección ahora. Puedes seguir y pedirle a Koa en Descubrir."));
  }, [step, genres, themes, picksKey, loadPicks]);

  /* ---------- paso 2 ---------- */
  const has = (list: string[], s: string) => list.some((x) => x.toLowerCase() === s.toLowerCase());
  const addTo = (list: string[], raw: string): string[] | null => {
    const s = raw.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!s) return null;
    if (has(list, s)) {
      setHint(`«${s}» ya está en tu lista.`);
      return null;
    }
    if (list.length >= MAXT) {
      setHint("Ya tienes 12 temas: quita uno para añadir otro.");
      return null;
    }
    setHint("");
    setPendingDel(false);
    setLastAdded(s);
    return [...list, s];
  };
  const addTheme = (raw: string) => {
    const next = addTo(themes, raw);
    if (next) setThemes(next);
    return !!next;
  };
  const removeTheme = (s: string) => {
    setThemes((l) => l.filter((x) => x !== s));
    setPendingDel(false);
    setHint("");
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const v = draft;
    if ((e.key === "Enter" || e.key === ",") && v.trim()) {
      e.preventDefault();
      if (addTheme(v)) setDraft("");
    } else if (e.key === "Enter") e.preventDefault();
    else if (e.key === "Backspace" && !v && themes.length) {
      e.preventDefault();
      if (pendingDel) removeTheme(themes[themes.length - 1]);
      else setPendingDel(true);
    } else if (pendingDel) setPendingDel(false);
  };
  const onDraft = (v: string) => {
    if (!v.includes(",")) return setDraft(v);
    const parts = v.split(",");
    let list = themes;
    parts.slice(0, -1).forEach((p) => {
      const n = addTo(list, p);
      if (n) list = n;
    });
    if (list !== themes) setThemes(list);
    setDraft(parts[parts.length - 1]);
  };
  const full = themes.length >= MAXT;
  const hint2 = hint || (themes.length < MINT ? `Añade ${MINT - themes.length} más para seguir.` : "");

  /* ---------- paso 4 ---------- */
  async function toggleWish(pick: OnboardingPick) {
    if (saved.includes(pick.book.catalog_id) || saving) return;
    setSaving(pick.book.catalog_id);
    try {
      await saveWish(pick);
      setSaved((s) => [...s, pick.book.catalog_id]);
      setBump((b) => b + 1);
    } catch {
      setPicksError("No pudimos guardar ese libro. Inténtalo otra vez.");
    } finally {
      setSaving(null);
    }
  }

  /* ---------- flujo ---------- */
  const valid = (st: number) => (st === 1 ? genres.length > 0 : st === 2 ? themes.length >= MINT : true);
  const go = (n: number, d: number) => {
    setDir(d);
    setStep(n);
  };
  const next = () => {
    if (!valid(step) || busy) return;
    if (step < 4) return go(step + 1, 1);
    onFinish({ genres, themes, pace }, "/discover");
  };
  const nextLabel = step === 3 ? "Ver mi selección" : step === 4 ? (busy ? "Guardando…" : "Descubrir mis tres opciones") : "Continuar";
  const [title, sub] = COPY[step];

  return (
    <div className="ko">
      <style>{CSS}</style>
      <section className="card" aria-labelledby="ko-title">
        <div className="steps" role="list" aria-label="Progreso del perfil lector">
          {[1, 2, 3, 4].map((n, i) => (
            <button key={n} type="button" role="listitem" aria-label={n < step ? `Volver al paso ${n}` : `Paso ${n} de 4`} aria-current={n === step ? "step" : undefined} disabled={n > step}
              style={{ "--f": i < step ? 1 : 0 } as CSSProperties} onClick={() => { if (n < step) go(n, -1); }} />
          ))}
        </div>
        <div className="top">
          <span><b>{step * 25}% de tu perfil lector</b> <span aria-hidden="true">✦</span></span>
          <span className="count" ref={countRef} aria-live="polite" title="Libros guardados en deseos">
            <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
            <span>{saved.length}</span>
            <span className="sr-only">{saved.length === 1 ? "libro guardado en deseos" : "libros guardados en deseos"}</span>
          </span>
        </div>
        <div className="badge">
          <img src="/koa/icon.webp" alt="" width={18} height={18} />
          <span>{step === 4 ? "Elegidos para ti" : "Koa te conoce"}</span>
        </div>
        <h1 id="ko-title">{title}</h1>
        <p className="sub">{sub}</p>

        <div className={"stage" + (dir < 0 ? " back" : "")}>
          <div className={"pane" + (step === 1 ? " on" : "")}>
            <div className="lbl">Géneros <span>(elige los que quieras)</span></div>
            <div className="who">
              {GENRES.map((g) => (
                <button key={g.n} type="button" aria-pressed={genres.includes(g.n)}
                  onClick={() => setGenres((l) => (l.includes(g.n) ? l.filter((x) => x !== g.n) : [...l, g.n]))}>
                  <span className="ic" style={{ background: g.c }}><Pixel rows={g.px} /></span>
                  <span><b>{g.n}</b><small>{g.d}</small></span>
                </button>
              ))}
            </div>
            <div className="hint">{step === 1 && !genres.length ? "Elige al menos uno para seguir." : ""}</div>
          </div>

          <div className={"pane" + (step === 2 ? " on" : "")}>
            <div className="lbl"><label htmlFor="ko-th">Temas <span>(3 a 12)</span></label><span className={"cnt" + (full ? " full" : "")}>{themes.length}/{MAXT}</span></div>
            <div className="tags" onClick={() => inputRef.current?.focus()}>
              {themes.map((s, i) => (
                <span key={s} className={"tag" + (pendingDel && i === themes.length - 1 ? " pending" : "")} style={s === lastAdded ? undefined : { animation: "none" }}>
                  {s}
                  <button type="button" aria-label={`Quitar ${s}`} onClick={(e) => { e.stopPropagation(); removeTheme(s); inputRef.current?.focus(); }}><X /></button>
                </span>
              ))}
              <input id="ko-th" ref={inputRef} autoComplete="off" aria-describedby="ko-h2" value={draft} disabled={full}
                placeholder={full ? "Ese es el máximo" : themes.length ? "Añade otro tema…" : "Escribe un tema y pulsa Enter"}
                onChange={(e) => onDraft(e.target.value)} onKeyDown={onKey}
                onBlur={() => { if (draft.trim() && addTheme(draft)) setDraft(""); }} />
            </div>
            <div className="hint" id="ko-h2" aria-live="polite">{hint2}</div>
            <div className="sg-l">Ideas para empezar:</div>
            <div className="suggs">
              {SUGG.filter((s) => !has(themes, s)).map((s) => (
                <button key={s} type="button" className="sg" disabled={full} onClick={() => addTheme(s)}>{s}</button>
              ))}
            </div>
          </div>

          <div className={"pane" + (step === 3 ? " on" : "")}>
            <div className="lbl">Tu ritmo</div>
            <div className="who pace" role="radiogroup" aria-label="Ritmo de lectura">
              {PACES.map((p) => (
                <button key={p.v} type="button" role="radio" aria-checked={pace === p.v} tabIndex={pace === p.v ? 0 : -1}
                  onKeyDown={(e) => { const i = PACES.findIndex((x) => x.v === pace); const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const next = PACES[(i + d + PACES.length) % PACES.length]; setPace(next.v); (e.currentTarget.parentElement?.children[PACES.indexOf(next)] as HTMLElement | undefined)?.focus(); }} onClick={() => setPace(p.v)}>
                  <span className="ic" style={{ background: "oklch(0.71 0.15 278 / 0.16)" }}><Pixel rows={p.px} /></span>
                  <span><b>{p.t}</b><small>{p.d}</small></span>
                </button>
              ))}
            </div>
          </div>

          <div className={"pane" + (step === 4 ? " on" : "")}>
            {step === 4 && (
              <div className="grid">
                {!picks && !picksError && <span role="status" className="sr-only">Buscando libros para ti…</span>}
                {!picks && !picksError && [0, 1, 2, 3].map((i) => <div key={i} className="skeleton" aria-hidden="true" />)}
                {picks && !picks.length && <div className="hint" style={{ gridColumn: "1/-1", textAlign: "center", padding: "40px 0" }}>Hoy el catálogo no devolvió libros nuevos para ti. Koa puede buscar más en Descubrir.</div>}
                {picks?.map((pick, i) => {
                  const liked = saved.includes(pick.book.catalog_id);
                  return (
                    <article key={pick.book.catalog_id} className="prod" style={{ animationDelay: `${i * 60}ms` }}>
                      <div className="art">{pick.book.cover_url && <img src={pick.book.cover_url} alt={`Portada de ${pick.book.title}`} width={128} height={192} loading="lazy" />}</div>
                      <span className="match">Por {pick.label}</span>
                      <button type="button" className="heart" aria-pressed={liked} disabled={saving === pick.book.catalog_id}
                        aria-label={liked ? `Guardado en deseos: ${pick.book.title}` : `Quiero leerlo: ${pick.book.title}`} onClick={() => void toggleWish(pick)}>
                        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
                      </button>
                      <b title={pick.book.title}>{pick.book.title}</b>
                      <small>{pick.book.author}</small>
                    </article>
                  );
                })}
              </div>
            )}
            {picksError && <div className="err" role="alert">{picksError}</div>}
          </div>
        </div>

        {error && <div className="err" role="alert">{error}</div>}
        <div className="foot">
          <button type="button" className="btn" disabled={step === 1 || busy} onClick={() => step > 1 && go(step - 1, -1)}>Atrás</button>
          <button type="button" className="btn dark" disabled={!valid(step) || busy} onClick={next}>{nextLabel}</button>
        </div>
        <div className="more">
          {step === 4 && <button type="button" disabled={busy} onClick={() => onFinish({ genres, themes, pace }, "/library")}>Añadir o importar mis libros</button>}
          <button type="button" disabled={busy} onClick={onSkip}>Ahora no, prefiero explorar</button>
        </div>
      </section>
    </div>
  );
}
