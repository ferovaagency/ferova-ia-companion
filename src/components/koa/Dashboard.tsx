import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Paneles estilo Spike (barra lateral por secciones, tarjetas de estadística, bienvenida y
// filas de distribución) con el vidrio y los colores de Koa. Los usan Mi refugio y el admin.
export type DashNavItem = { id: string; label: string; icon: LucideIcon; badge?: number | string; group?: string };

export function DashboardShell({
  title,
  nav,
  active,
  onChange,
  footer,
  children,
}: {
  title: string;
  nav: DashNavItem[];
  active: string;
  onChange: (id: string) => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const groups = [...new Set(nav.map((n) => n.group ?? ""))];
  return (
    <div className="dash">
      <aside className="dash-side" aria-label={title}>
        <p className="dash-side-title">{title}</p>
        <nav className="dash-nav" aria-label={`Secciones de ${title}`}>
          {groups.map((group) => (
            <div key={group} className="dash-group">
              {group && <p className="dash-group-label">{group}</p>}
              {nav.filter((n) => (n.group ?? "") === group).map((n) => (
                <button key={n.id} type="button" aria-current={active === n.id ? "true" : undefined}
                  className={cn("dash-link", active === n.id && "active")} onClick={() => onChange(n.id)}>
                  <n.icon size={17} />
                  <span>{n.label}</span>
                  {n.badge !== undefined && n.badge !== 0 && <span className="dash-badge">{n.badge}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        {footer && <div className="dash-side-foot">{footer}</div>}
      </aside>
      <div className="dash-main">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = "lavender", hint }: { label: string; value: ReactNode; icon: LucideIcon; tone?: "lavender" | "ember" | "mint" | "rose"; hint?: string }) {
  return (
    <div className="dash-card dash-stat">
      <span className={cn("dash-stat-icon", tone)}><Icon size={18} /></span>
      <div>
        <p className="dash-stat-label">{label}</p>
        <p className="dash-stat-value">{value}</p>
        {hint && <p className="dash-stat-hint">{hint}</p>}
      </div>
    </div>
  );
}

export function WelcomeCard({ title, subtitle, items, image }: { title: string; subtitle: string; items: { icon: LucideIcon; value: ReactNode; label: string; tone?: "lavender" | "ember" | "mint" | "rose" }[]; image: string }) {
  return (
    <section className="dash-card dash-welcome">
      <div className="dash-welcome-text">
        <h2>{title}</h2>
        <p className="koa-muted">{subtitle}</p>
        <ul>
          {items.map((it) => (
            <li key={it.label}>
              <span className={cn("dash-stat-icon", it.tone ?? "lavender")}><it.icon size={16} /></span>
              <span><b>{it.value}</b><small>{it.label}</small></span>
            </li>
          ))}
        </ul>
      </div>
      <img src={image} alt="" width={220} height={220} className="dash-welcome-art" />
    </section>
  );
}

export function DistributionCard({ title, subtitle, rows }: { title: string; subtitle?: string; rows: { label: string; value: number; tone?: "lavender" | "ember" | "mint" | "rose" }[] }) {
  const total = rows.reduce((n, r) => n + r.value, 0);
  return (
    <section className="dash-card">
      <h3 className="dash-card-title">{title}</h3>
      {subtitle && <p className="koa-muted text-xs">{subtitle}</p>}
      <ul className="dash-dist">
        {rows.map((r) => {
          const pct = total ? Math.round((100 * r.value) / total) : 0;
          return (
            <li key={r.label}>
              <span className="dash-dist-label">{r.label}</span>
              <span className="dash-dist-bar"><span className={r.tone ?? "lavender"} style={{ width: `${pct}%` }} /></span>
              <span className="dash-dist-value">{r.value}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
