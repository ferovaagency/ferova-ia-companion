import * as React from "react";
import { Link } from "@tanstack/react-router";
import { BookHeart, CreditCard, FileText, House, List, LogOut, NotebookPen, Settings, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Menú de perfil (adaptado de kokonutui/profile-dropdown): sin next/image ni next/link,
// con las rutas de Lee con Koa y los colores del tema.
export interface ProfileData {
  name: string;
  email: string;
  avatar?: string | null;
  plan?: "Pro" | "Gratis" | null;
  isAdmin?: boolean;
}

type Item = { label: string; to: string; icon: React.ReactNode; value?: string | null; search?: Record<string, unknown> };

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "K";
}

export function ProfileDropdown({
  data,
  onSignOut,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { data: ProfileData; onSignOut: () => void }) {
  const [open, setOpen] = React.useState(false);
  const items: Item[] = [
    { label: "Mi refugio", to: "/refuge", icon: <House className="h-4 w-4" /> },
    { label: "Cuaderno", to: "/notebook", icon: <NotebookPen className="h-4 w-4" />, search: { book: undefined } },
    { label: "Mis listas", to: "/lists", icon: <List className="h-4 w-4" /> },
    { label: "Mi plan", to: "/settings", icon: <CreditCard className="h-4 w-4" />, value: data.plan },
    { label: "Preferencias lectoras", to: "/onboarding", icon: <BookHeart className="h-4 w-4" /> },
    { label: "Ajustes y ayuda", to: "/settings", icon: <Settings className="h-4 w-4" /> },
    ...(data.isAdmin ? [{ label: "Administración", to: "/admin", icon: <ShieldCheck className="h-4 w-4" /> }] : []),
    { label: "Tratamiento de datos", to: "/privacidad", icon: <FileText className="h-4 w-4" /> },
  ];

  return (
    <div className={cn("relative", className)} {...props}>
      <DropdownMenu onOpenChange={setOpen}>
        <div className="group relative">
          <DropdownMenuTrigger asChild>
            <button type="button" className="koa-profile-trigger" aria-label={`Menú de ${data.name}`}>
              <span className="koa-profile-text">
                <span className="block text-sm font-semibold leading-tight tracking-tight">{data.name}</span>
                <span className="block text-xs leading-tight text-muted-foreground">{data.email}</span>
              </span>
              <span className="koa-avatar-ring">
                <span className="koa-avatar">
                  {data.avatar ? <img src={data.avatar} alt="" width={36} height={36} /> : initials(data.name)}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>

          <div
            className={cn(
              "pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2 transition-[opacity,transform,color] duration-200 max-sm:hidden",
              open ? "opacity-100" : "opacity-60 group-hover:opacity-100",
            )}
          >
            <svg width="12" height="24" viewBox="0 0 12 24" fill="none" aria-hidden="true"
              className={cn("transition-[opacity,transform,color] duration-200", open ? "scale-110 text-primary" : "text-muted-foreground")}>
              <path d="M2 4C6 8 6 16 2 20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          <DropdownMenuContent align="end" sideOffset={8} className="koa-profile-menu">
            <div className="space-y-1">
              {items.map((item) => (
                <DropdownMenuItem key={item.label} asChild>
                  <Link to={item.to} search={item.search as never} className="koa-profile-item">
                    <span className="flex flex-1 items-center gap-2.5">
                      {item.icon}
                      <span className="whitespace-nowrap text-sm font-medium tracking-tight">{item.label}</span>
                    </span>
                    {item.value && <span className={cn("koa-profile-badge", item.value === "Pro" && "pro")}>{item.value}</span>}
                  </Link>
                </DropdownMenuItem>
              ))}
            </div>
            <DropdownMenuSeparator className="my-3 bg-gradient-to-r from-transparent via-border to-transparent" />
            <DropdownMenuItem asChild>
              <button type="button" onClick={onSignOut} className="koa-profile-signout">
                <LogOut className="h-4 w-4" />
                <span className="text-sm font-medium">Cerrar sesión</span>
              </button>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </div>
      </DropdownMenu>
    </div>
  );
}
