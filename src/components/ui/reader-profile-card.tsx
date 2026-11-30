import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

// Tarjeta de perfil lector (inspirada en «Freelancer Profile Card» de lavikatiyar):
// portada, avatar montado sobre ella, nombre, fila de tres datos y una acción a lo ancho.
export function ReaderProfileCard({
  name,
  subtitle,
  cover,
  avatar,
  corner,
  stats,
  action,
}: {
  name: string;
  subtitle: string;
  cover?: ReactNode;
  avatar?: ReactNode;
  corner?: ReactNode;
  stats: { icon: LucideIcon; value: ReactNode; label: string }[];
  action?: ReactNode;
}) {
  return (
    <article className="rpc">
      <div className="rpc-cover">
        {cover}
        {corner && <div className="rpc-corner">{corner}</div>}
      </div>
      <div className="rpc-avatar">{avatar ?? <img src="/koa/icon.webp" alt="" width={84} height={84} />}</div>
      <div className="rpc-body">
        <h3 className="rpc-name">{name}</h3>
        <p className="rpc-sub">{subtitle}</p>
        <dl className="rpc-stats">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="rpc-stat-value"><s.icon size={14} />{s.value}</span>
                <span className="rpc-stat-label">{s.label}</span>
              </dd>
            </div>
          ))}
        </dl>
        {action && <div className="rpc-action">{action}</div>}
      </div>
    </article>
  );
}
