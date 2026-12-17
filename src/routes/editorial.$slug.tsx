import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/koa/UI";

type PublicEditorial = { slug: string; name: string; description: string; logo_url: string | null; store_url: string | null };

// Tabla pública de solo lectura (RLS: solo perfiles verificados; columnas limitadas).
const editorialOptions = (slug: string) => ({
  queryKey: ["editorial-profile", slug],
  queryFn: async (): Promise<PublicEditorial | null> => {
    const client = supabase as unknown as { from: (t: string) => any };
    const { data, error } = await client.from("editorial_profiles").select("slug,name,description,logo_url,store_url").eq("slug", slug.toLowerCase()).maybeSingle();
    if (error) throw error;
    return data as PublicEditorial | null;
  },
});

export const Route = createFileRoute("/editorial/$slug")({
  ssr: false,
  head: ({ params }) => ({
    meta: [
      { title: "Editorial verificada — Lee con Koa" },
      { name: "description", content: "Perfil de una editorial verificada en Lee con Koa." },
      { property: "og:title", content: "Editorial verificada — Lee con Koa" },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `https://librero-ia.ferova.com.co/editorial/${params.slug}` }],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(editorialOptions(params.slug)),
  component: EditorialPage,
});

function EditorialPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(editorialOptions(slug));
  return (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-12 max-w-2xl">
        {!data ? (
          <div className="text-center space-y-3 py-10">
            <h1>Editorial no disponible</h1>
            <p className="koa-muted">Este perfil no existe o aún no está verificado.</p>
            <Link to="/" className="koa-secondary">Volver al inicio</Link>
          </div>
        ) : (
          <article className="adv-pebble space-y-5 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              {data.logo_url ? (
                <img src={data.logo_url} alt={`Logo de ${data.name}`} width={96} height={96} loading="lazy" referrerPolicy="no-referrer" className="w-24 h-24 rounded-2xl object-contain bg-white border border-border" />
              ) : (
                <div aria-hidden className="w-24 h-24 rounded-2xl bg-secondary grid place-items-center text-3xl font-bold">{data.name.slice(0, 1).toUpperCase()}</div>
              )}
              <div className="min-w-0">
                <h1 className="break-words">{data.name}</h1>
                <p className="inline-flex items-center gap-1.5 text-sm text-primary mt-1"><BadgeCheck size={16} aria-hidden /> Editorial verificada</p>
              </div>
            </div>
            {data.description && <p className="koa-muted whitespace-pre-wrap break-words">{data.description}</p>}
            {data.store_url && (
              <a href={data.store_url} target="_blank" rel="noopener noreferrer nofollow" className="koa-button inline-flex items-center gap-2">
                Ver su tienda <ExternalLink size={16} aria-hidden />
              </a>
            )}
          </article>
        )}
      </div>
    </main>
  );
}
