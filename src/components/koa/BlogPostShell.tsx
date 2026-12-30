import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { PublicHeader } from "@/components/koa/UI";

/** Plantilla visual de un artículo: cabecera, migas de pan y contenedor de lectura. Usar con blogPostHead() en `head`. */
export function BlogPostShell({ title, eyebrow = "Guías de lectura", children }: { title: string; eyebrow?: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader active="blog" />
      <main className="max-w-3xl mx-auto px-6 py-12">
        <nav aria-label="Migas de pan" className="text-sm text-muted-foreground mb-6">
          <Link to="/" className="underline">Inicio</Link> / <Link to="/blog" className="underline">Blog</Link>
        </nav>
        <article className="prose prose-invert max-w-none">
          <span className="font-mono-label text-accent uppercase tracking-wider text-xs">{eyebrow}</span>
          <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-6">{title}</h1>
          {children}
        </article>
      </main>
    </div>
  );
}
