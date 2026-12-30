import { createFileRoute, Outlet, redirect, useLocation } from "@tanstack/react-router";
import { AppShell, QuickShell } from "@/components/koa/UI";
import { getSessionUser, needsOnboarding } from "@/lib/session-user";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // Sesión local: sin ida y vuelta al servidor en cada navegación.
    const { data } = await getSessionUser();
    if (!data.user) {
      // Quien abrió el icono "Leer ahora" sin sesión vuelve ahí después de entrar.
      if (location.pathname === "/ahora") sessionStorage.setItem("koa-return", "/ahora");
      throw redirect({ to: "/auth" });
    }
    // Quien llegó por un enlace de club abierto vuelve a esa página para unirse.
    const pending = sessionStorage.getItem("koa-club-join");
    if (pending) {
      try {
        const { slug, code } = JSON.parse(pending) as { slug: string; code: string };
        if (/^[a-z0-9-]+$/.test(slug) && /^[0-9a-f]{32}$/.test(code)) throw redirect({ to: "/club/$slug", params: { slug }, search: { c: code } });
      } catch (e) { if (e && typeof e === "object" && "isRedirect" in e) throw e; }
      sessionStorage.removeItem("koa-club-join");
    }
    // Todo lector nuevo pasa primero por el onboarding (una consulta por carga).
    if (location.pathname !== "/onboarding" && (await needsOnboarding(data.user.id))) {
      throw redirect({ to: "/onboarding" });
    }
    if (location.pathname !== "/onboarding" && sessionStorage.getItem("koa-return")) {
      sessionStorage.removeItem("koa-return");
      if (location.pathname !== "/ahora") throw redirect({ to: "/ahora" });
    }
    return { user: data.user };
  },
  component: Shell,
});
function Shell() {
  const { pathname } = useLocation();
  return pathname === "/ahora" ? <QuickShell><Outlet /></QuickShell> : <AppShell><Outlet /></AppShell>;
}
