import { lazy, Suspense, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { clearPrivateView } from "@/lib/privacy-cache";
import { BookOpen, Library, Sparkles, Loader2, Compass, House } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getSessionUser } from "@/lib/session-user";
import { usePlan } from "@/hooks/use-plan";
import type { ProfileData } from "@/components/ui/profile-dropdown";
// El menú de perfil (Radix Menu + Floating UI, ~45 KB) se carga aparte: mientras llega se ve
// un botón idéntico, así la primera pantalla no lo espera.
const ProfileDropdown = lazy(() => import("@/components/ui/profile-dropdown").then((m) => ({ default: m.ProfileDropdown })));
function ProfileTrigger({ data }: { data: ProfileData }) {
  const initials = data.name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "K";
  return (
    <div className="relative">
      <button type="button" className="koa-profile-trigger" aria-label={`Menú de ${data.name}`} aria-busy="true">
        <span className="koa-profile-text">
          <span className="block text-sm font-semibold leading-tight tracking-tight">{data.name}</span>
          <span className="block text-xs leading-tight text-muted-foreground">{data.email}</span>
        </span>
        <span className="koa-avatar-ring"><span className="koa-avatar">{initials}</span></span>
      </button>
    </div>
  );
}
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ProBanner } from "./ProBanner";
import { AdventPromo } from "./AdventPromo";
import { ConsentGate } from "./ConsentGate";
import { NewYearGoal } from "./NewYearGoal";
export function Koa({
  pose = "welcome",
  className = "",
}: {
  pose?: "welcome" | "read" | "meditate" | "celebrate";
  className?: string;
}) {
  return (
    <img
      src={`/koa/${pose}.webp`}
      alt={`Koa, tu compañero lector`}
      className={`koa-portrait ${className}`}
      width={320}
      height={320}
    />
  );
}
export function Brand() {
  return (
    <Link to="/discover" className="koa-brand">
      <img src="/koa/icon.webp" alt="" width={30} height={30} />
      <span>Lee con Koa</span>
    </Link>
  );
}
const tabs = [
  { to: "/discover", label: "Descubrir", icon: Sparkles },
  { to: "/library", label: "Biblioteca", icon: Library },
  { to: "/read", label: "Leer", icon: BookOpen },
  { to: "/adventures", label: "Aventuras", icon: Compass },
  { to: "/refuge", label: "Mi refugio", icon: House },
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: session } = useQuery({ queryKey: ["koa-session-user"], queryFn: getSessionUser, staleTime: 5 * 60_000 });
  const { plan } = usePlan();
  const user = session?.data.user;
  const email = user?.email ?? "";
  const name = (user?.user_metadata?.name as string | undefined) || email.split("@")[0] || "Lector";
  async function signOut() {
    await queryClient.cancelQueries();
    clearPrivateView(queryClient);
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className={`koa-app${pathname === "/library" ? " koa-library-shell" : ""}`}>
      <a className="skip-link" href="#main-content">
        Saltar al contenido
      </a>
      <header className="koa-header">
        <Brand />
        <nav aria-label="Navegación principal" className="koa-desktop-nav">
          {tabs.map((t) => (
            <Link key={t.to} to={t.to} className={pathname.startsWith(t.to) ? "active" : ""}>
              <t.icon size={15} />
              {t.label}
            </Link>
          ))}
        </nav>
        <Suspense fallback={<ProfileTrigger data={{ name, email }} />}>
          <ProfileDropdown
            onSignOut={() => void signOut()}
            data={{ name, email, plan: plan ? (plan.pro ? "Pro" : "Gratis") : null, isAdmin: plan?.source === "admin" }}
          />
        </Suspense>
      </header>
      <div id="main-content" tabIndex={-1} className="koa-container outline-none">
        <ProBanner />
        {children}
        <AdventPromo />
        <ConsentGate />
        <NewYearGoal />
      </div>
      <nav aria-label="Navegación móvil" className="koa-mobile-nav">
        {tabs.map((t) => (
          <Link key={t.to} to={t.to} className={pathname.startsWith(t.to) ? "active" : ""}>
            <t.icon size={20} />
            <span>{t.label}</span>
          </Link>
        ))}
      </nav>
      <footer className="koa-footer">
        Lee con Koa <span>Un libro para tu momento. A tu ritmo.</span>
        <Link to="/privacidad">Tratamiento de datos</Link>
      </footer>
    </div>
  );
}
/** Pantalla rápida: sin menús ni avisos, solo la lectura. El consentimiento sí se pide. */
export function QuickShell({ children }: { children: ReactNode }) {
  return (
    <div className="koa-app koa-quick">
      <div id="main-content" className="koa-quick-main">
        {children}
        <ConsentGate />
      </div>
    </div>
  );
}
// Encabezado de las páginas públicas (FAQ, planes, privacidad, blog): igual al de la portada.
export function PublicHeader({ active }: { active?: "pro" | "faq" | "privacidad" | "blog" }) {
  return (
    <header className="koa-header">
      <Link to="/" className="koa-brand">
        <img src="/koa/icon.webp" alt="" width={30} height={30} />
        <span>Lee con Koa</span>
      </Link>
      <nav aria-label="Secciones" className="koa-desktop-nav">
        <Link to="/">Inicio</Link>
        <Link to="/pro" className={active === "pro" ? "active" : ""}>Planes</Link>
        <Link to="/faq" className={active === "faq" ? "active" : ""}>Ayuda</Link>
        <Link to="/blog/mejores-recomendadores-libros-ia" className={active === "blog" ? "active" : ""}>Lecturas</Link>
      </nav>
      <Link to="/auth" className="koa-button">Entrar</Link>
    </header>
  );
}
export function PageTitle({
  eyebrow,
  title,
  children,
  actions,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="koa-page-title">
      <div>
        <p className="koa-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {children && <p className="koa-muted mt-3 max-w-2xl">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="koa-error">
      {children}
      {typeof children === "string" && /Lee con Koa Pro/.test(children) && (
        <>
          {" "}
          <Link to="/pro" className="underline font-semibold">Ver Lee con Koa Pro</Link>
        </>
      )}
    </p>
  );
}
export function Loading() {
  return (
    <div role="status" className="py-20 flex justify-center gap-3">
      <Loader2 className="animate-spin" /> Preparando tu refugio…
    </div>
  );
}
export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="koa-empty">
      <Koa pose="read" className="w-32 mx-auto" />
      <h2>{title}</h2>
      <div className="koa-muted mt-3">{children}</div>
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className={wide ? "koa-modal sm:max-w-4xl" : "koa-modal"} aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function KoaMessage({ children }: { children: ReactNode }) {
  return (
    <aside className="koa-message">
      <img src="/koa/welcome.webp" alt="" />
      <div>
        <p className="koa-eyebrow text-accent mb-2">Un momento con Koa</p>
        <p>{children}</p>
      </div>
    </aside>
  );
}
