import { createFileRoute } from "@tanstack/react-router";

// Puerta de la app móvil: JSON simple hacia las mismas funciones de servidor de la web.
export const Route = createFileRoute("/api/movil/$accion")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const { mobileApi } = await import("@/lib/mobile-api.server");
        return mobileApi(request, params.accion);
      },
    },
  },
});
