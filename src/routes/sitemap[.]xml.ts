import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { sitemapIndex } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemap.xml")({ server: { handlers: { GET: () => sitemapIndex() } } });
