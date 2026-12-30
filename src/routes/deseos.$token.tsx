import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { BookOpen, Gift } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { BookCover } from "@/components/BookCover";
import { ErrorNotice, Loading, PublicHeader } from "@/components/koa/UI";
import { AMAZON_DISCLOSURE, amazonSearchUrl } from "@/lib/amazon";
import { userError } from "@/lib/koa-data";

const listSchema = z.object({
  name: z.string(),
  message: z.string(),
  reading: z.object({ year: z.number(), finished: z.number(), current: z.array(z.object({ title: z.string(), author: z.string() })) }).nullable(),
  wishes: z.array(z.object({ title: z.string(), author: z.string(), cover_url: z.string().nullable() })),
});

export const Route = createFileRoute("/deseos/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Lista de deseos lectora — Lee con Koa" },
      { name: "description", content: "Una lista de libros para acertar con el regalo." },
      { property: "og:title", content: "Mi lista de deseos lectora" },
      { property: "og:description", content: "Libros que me encantaría leer. Por si buscas qué regalarme." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      // El enlace es solo para quien lo recibe: ni buscadores ni la tienda ven su dirección.
      { name: "robots", content: "noindex,nofollow" },
      { name: "referrer", content: "origin" },
    ],
  }),
  component: WishListPage,
});

function WishListPage() {
  const { token } = Route.useParams();
  const { data, error, isLoading } = useQuery({ queryKey: ["koa-wish-list", token], staleTime: 30_000, queryFn: async () => {
    if (!/^[0-9a-f]{32}$/.test(token)) return null;
    const client = supabase as unknown as { rpc: (fn: string, args: object) => Promise<{ data: unknown; error: Error | null }> };
    const { data, error } = await client.rpc("reader_wish_link_public", { p_token: token });
    if (error) throw error;
    return data ? listSchema.parse(data) : null;
  } });
  return (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-10 max-w-4xl">
        {isLoading ? <Loading /> : error ? <ErrorNotice>{userError(error)}</ErrorNotice> : !data ? (
          <div className="text-center space-y-3 py-10">
            <h1>Lista no disponible</h1>
            <p className="koa-muted">Este enlace no existe o su dueña o dueño dejó de compartirlo.</p>
            <Link to="/" className="koa-secondary">Ir al inicio</Link>
          </div>
        ) : (
          <div className="space-y-6">
            <header>
              <p className="koa-eyebrow"><Gift size={14} className="inline mr-1" aria-hidden />Lista de deseos</p>
              <h1 className="break-words">Los libros que quiere {data.name}</h1>
              {data.message && <p className="mt-4 whitespace-pre-wrap break-words max-w-2xl">{data.message}</p>}
            </header>
            {data.reading && (data.reading.finished > 0 || data.reading.current.length > 0) && (
              <section className="koa-card flex gap-3 items-start">
                <BookOpen size={20} className="text-primary shrink-0 mt-1" aria-hidden />
                <div className="space-y-1">
                  {data.reading.finished > 0 && <p>Ha terminado {data.reading.finished} {data.reading.finished === 1 ? "libro" : "libros"} en {data.reading.year}.</p>}
                  {data.reading.current.length > 0 && <p>Ahora lee {data.reading.current.map((b) => `${b.title}, de ${b.author}`).join("; ")}.</p>}
                </div>
              </section>
            )}
            {data.wishes.length ? (
              <>
                <ul className="grid sm:grid-cols-2 gap-4">
                  {data.wishes.map((w) => (
                    <li key={`${w.title}-${w.author}`} className="koa-card flex gap-4">
                      <BookCover book={w} className="w-20 h-28 shrink-0" />
                      <div className="min-w-0 flex flex-col">
                        <h2 className="font-bold text-base break-words">{w.title}</h2>
                        <p className="koa-muted text-sm">{w.author}</p>
                        <a className="koa-secondary mt-auto w-fit" href={amazonSearchUrl(w.title, w.author)} target="_blank" rel="sponsored noopener noreferrer">Buscar en Amazon</a>
                      </div>
                    </li>
                  ))}
                </ul>
                <p className="koa-muted text-xs">{AMAZON_DISCLOSURE} También puedes buscarlos en tu librería de confianza.</p>
              </>
            ) : <p className="koa-muted">La lista está vacía por ahora. Vuelve más adelante.</p>}
          </div>
        )}
      </div>
    </main>
  );
}
