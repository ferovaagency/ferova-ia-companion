import { createFileRoute } from "@tanstack/react-router";

// Envía el aviso por correo de una solicitud nueva (Koa, One y las dos webs). Ver docs/avisos-por-correo.md.
export const Route = createFileRoute("/api/public/aviso")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { recibirAviso } = await import("@/lib/avisos.server");
        return recibirAviso(request);
      },
    },
  },
});
