import { createFileRoute } from "@tanstack/react-router";

// Disparador diario del conector de catálogo. Solo con CATALOG_SYNC_SECRET en el encabezado Authorization.
export const Route = createFileRoute("/api/catalog/sync")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { authorizedSync, runCatalogSync } = await import("@/lib/catalog-connector.server");
        if (!authorizedSync(request)) return new Response("No autorizado", { status: 401 });
        try {
          return Response.json({ ok: true, summary: await runCatalogSync() });
        } catch (e) {
          console.error("[catalog-sync]", e);
          return Response.json({ ok: false }, { status: 500 });
        }
      },
    },
  },
});
