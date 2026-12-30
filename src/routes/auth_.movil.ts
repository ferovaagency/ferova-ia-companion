import { createFileRoute } from "@tanstack/react-router";

// Acceso con Google (o Apple) desde la app móvil. No usa la sesión de la web.
export const Route = createFileRoute("/auth_/movil")({
  server: {
    handlers: {
      GET: async () => {
        const { mobileAuthPage } = await import("@/lib/mobile-auth.server");
        return mobileAuthPage();
      },
    },
  },
});
