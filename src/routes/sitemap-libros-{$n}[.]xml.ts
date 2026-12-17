import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { booksSitemap } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemap-libros-{$n}.xml")({
  server: { handlers: { GET: ({ params }: { params: { n: string } }) => booksSitemap(Number(params.n)) } },
});
