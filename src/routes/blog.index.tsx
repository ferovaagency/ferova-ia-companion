import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/koa/UI";
import { BLOG_POSTS, blogIndexHead } from "@/lib/blog";

export const Route = createFileRoute("/blog/")({
  head: () => blogIndexHead(),
  component: BlogIndex,
});

const fmt = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });

function BlogIndex() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader active="blog" />
      <main className="max-w-3xl mx-auto px-6 py-12">
        <span className="font-mono-label text-accent uppercase tracking-wider text-xs">Blog</span>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-4">
          Lecturas y recomendaciones
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed mb-10">
          Guías para elegir tu próximo libro, listas por género y comparativas, del equipo de Lee con Koa.
        </p>
        <ul className="space-y-8">
          {BLOG_POSTS.map((p) => (
            <li key={p.slug}>
              <article>
                <time dateTime={p.datePublished} className="text-xs text-muted-foreground">
                  {fmt.format(new Date(p.datePublished))}
                </time>
                <h2 className="font-serif text-2xl font-bold mt-1 mb-2">
                  <a href={`/blog/${p.slug}`} className="hover:underline">
                    {p.title}
                  </a>
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-2">{p.description}</p>
                <a href={`/blog/${p.slug}`} className="text-accent inline-flex items-center gap-1 text-sm">
                  Leer guía <ArrowRight size={14} />
                </a>
              </article>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
