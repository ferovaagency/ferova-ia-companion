import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { buyRedirectUrl } from "@/lib/book-seo";
import { fetchCatalogIndex } from "@/lib/public-catalog";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const gone = () => new Response("No encontrado", { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });

// Redirección del botón de compra: añade utm y manda a la tienda de la editorial. Sin precios ni registro de clics (pendiente).
export const Route = createFileRoute("/ir/$id")({
  server: {
    handlers: {
      GET: async ({ params }: { params: { id: string } }) => {
        if (!UUID.test(params.id)) return gone();
        const book = (await fetchCatalogIndex().catch(() => [])).find((b) => b.id === params.id);
        const to = book?.product_url ? buyRedirectUrl(book.product_url, book.editorial_slug) : null;
        if (!to) return gone();
        return new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" } });
      },
    },
  },
});
