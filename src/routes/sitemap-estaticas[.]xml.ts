import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { staticSitemap } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemap-estaticas.xml")({ server: { handlers: { GET: () => staticSitemap() } } });
