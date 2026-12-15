import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "https://librero-ia.ferova.com.co";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/faq", changefreq: "monthly", priority: "0.7" },
          { path: "/privacidad", changefreq: "yearly", priority: "0.3" },
          { path: "/pro", changefreq: "monthly", priority: "0.7" },
          { path: "/blog/mejores-recomendadores-libros-ia", changefreq: "monthly", priority: "0.8" },
          { path: "/que-es-lee-con-koa", changefreq: "monthly", priority: "0.8" },
          { path: "/que-libro-leer-segun-tu-estado-de-animo", changefreq: "monthly", priority: "0.8" },
          { path: "/que-libro-leer-para-superar-una-ruptura-amorosa", changefreq: "monthly", priority: "0.8" },
          { path: "/auth", changefreq: "monthly", priority: "0.5" },
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});