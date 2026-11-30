import type React from "react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Progreso de lectura con Koa recorriendo un sendero de páginas.
// Inspirado en «Runway Loader» (aicanvas): misma pista con relleno, porcentaje grande y
// texto de estado, pero quien avanza es Koa y la meta es el libro terminado.
function stage(pct: number) {
  if (pct >= 100) return "¡Libro terminado!";
  if (pct >= 95) return "Últimas páginas";
  if (pct >= 75) return "Casi en el final";
  if (pct >= 50) return "Más allá de la mitad";
  if (pct >= 10) return "Tomando ritmo";
  if (pct > 0) return "Primeras páginas";
  return "Lista para empezar";
}

export function ReadingTrail({
  current,
  total,
  size = "lg",
  className,
}: {
  current: number;
  total: number;
  size?: "lg" | "sm";
  className?: string;
}) {
  const pct = total > 0 ? Math.max(0, Math.min(100, Math.round((100 * current) / total))) : 0;
  // Arranca en 0 y avanza hasta el valor real, para que Koa «camine» al abrir.
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);
  const label = total > 0 ? `Página ${current} de ${total}` : `Página ${current}`;
  return (
    <div className={cn("koa-trail", size === "sm" && "koa-trail-sm", pct >= 100 && "done", className)}>
      <div
        className="koa-trail-track"
        style={{ "--p": shown } as React.CSSProperties}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-valuetext={total > 0 ? `${pct} %, ${label}` : label}
        aria-label="Progreso de lectura"
      >
        <span className="koa-trail-clip" aria-hidden="true"><span className="koa-trail-fill" /></span>
        <span className="koa-trail-dash" aria-hidden="true" />
        <span className="koa-trail-goal" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
            <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
          </svg>
        </span>
        <span className="koa-trail-rail" aria-hidden="true">
          <span className="koa-trail-koa">
            <img src="/koa/icon.webp" alt="" width={34} height={34} />
          </span>
        </span>
      </div>
      {size === "lg" ? (
        <div className="koa-trail-meta">
          <p className="koa-trail-pct">
            {total > 0 ? pct : "—"}
            <small>%</small>
          </p>
          <p className="koa-trail-stage">{stage(pct)}</p>
          <p className="koa-trail-page">{label}</p>
        </div>
      ) : (
        <p className="koa-trail-mini">
          <span>{label}</span>
          {total > 0 && <span>{pct} %</span>}
        </p>
      )}
    </div>
  );
}
