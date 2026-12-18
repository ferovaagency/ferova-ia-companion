import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { editorialsSitemapResponse } from "@/lib/sitemaps";

export const Route = createFileRoute("/sitemap-editoriales.xml")({ server: { handlers: { GET: () => editorialsSitemapResponse() } } });
