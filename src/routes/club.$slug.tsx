import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { z } from "zod";
import { BadgeCheck, BookOpen, ExternalLink, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ErrorNotice, PublicHeader } from "@/components/koa/UI";
import { userError } from "@/lib/koa-data";
import { getSessionUser } from "@/lib/session-user";

const publicClubSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  members: z.number(),
  editorial: z.object({ slug: z.string(), name: z.string(), logo_url: z.string().nullable(), store_url: z.string().nullable() }).nullable(),
  readings: z.array(z.object({ title: z.string(), author: z.string(), chapters: z.number(), goal: z.string() })),
});
export const PENDING_CLUB_KEY = "koa-club-join";

// Función pública: solo devuelve datos del club abierto, nunca integrantes ni el código.
const clubOptions = (slug: string) => ({
  queryKey: ["koa-open-club", slug],
  queryFn: async () => {
    const client = supabase as unknown as { rpc: (fn: string, args: object) => Promise<{ data: unknown; error: Error | null }> };
    const { data, error } = await client.rpc("reader_open_club_public", { p_slug: slug });
    if (error) throw error;
    return data ? publicClubSchema.parse(data) : null;
  },
});

export const Route = createFileRoute("/club/$slug")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({ c: typeof search.c === "string" && /^[0-9a-f]{32}$/.test(search.c) ? search.c : undefined }),
  head: ({ params }) => ({
    meta: [
      { title: "Club de lectura — Lee con Koa" },
      { name: "description", content: "Club de lectura abierto de una editorial verificada en Lee con Koa." },
      { property: "og:title", content: "Club de lectura — Lee con Koa" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: `https://librero-ia.ferova.com.co/club/${params.slug}` }],
  }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(clubOptions(params.slug)),
  component: OpenClubPage,
});

function OpenClubPage() {
  const { slug } = Route.useParams();
  const { c: code } = Route.useSearch();
  const { data } = useSuspenseQuery(clubOptions(slug));
  const navigate = useNavigate();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void getSessionUser().then(({ data: s }) => {
      setSignedIn(Boolean(s.user));
      // Al volver del inicio de sesión ya estamos aquí: se limpia el pendiente.
      if (s.user) sessionStorage.removeItem(PENDING_CLUB_KEY);
    });
  }, []);

  async function join() {
    if (!code) return;
    setBusy(true); setError("");
    try {
      const client = supabase as unknown as { rpc: (fn: string, args: object) => Promise<{ data: string | null; error: Error | null }> };
      const { data: clubId, error: rpcError } = await client.rpc("reader_open_club_join", { p_code: code });
      if (rpcError || !clubId) throw rpcError ?? new Error("No pude unirte al club.");
      await navigate({ to: "/clubs/$clubId", params: { clubId } });
    } catch (e) { setError(userError(e)); } finally { setBusy(false); }
  }

  return (
    <main className="koa-app">
      <PublicHeader />
      <div className="koa-container py-12 max-w-2xl">
        {!data ? (
          <div className="text-center space-y-3 py-10">
            <h1>Club no disponible</h1>
            <p className="koa-muted">Este club no existe o ya no es abierto.</p>
            <Link to="/" className="koa-secondary">Volver al inicio</Link>
          </div>
        ) : (
          <article className="adv-pebble space-y-6">
            <div>
              <h1 className="break-words">{data.name}</h1>
              <p className="koa-muted mt-1 inline-flex items-center gap-1.5 text-sm"><Users size={16} aria-hidden /> {data.members} {data.members === 1 ? "integrante" : "integrantes"}</p>
            </div>
            {data.description && <p className="koa-muted whitespace-pre-wrap break-words">{data.description}</p>}
            {data.editorial && (
              <p className="text-sm">
                <BadgeCheck size={16} aria-hidden className="inline mr-1.5 text-primary" />
                Club de <Link to="/editorial/$slug" params={{ slug: data.editorial.slug }} className="underline">{data.editorial.name}</Link>, editorial verificada.
                {data.editorial.store_url && <> <a href={data.editorial.store_url} target="_blank" rel="noopener noreferrer nofollow" className="underline inline-flex items-center gap-1">Su tienda <ExternalLink size={14} aria-hidden /></a></>}
              </p>
            )}
            <section>
              <h2 className="text-lg font-bold flex items-center gap-2"><BookOpen size={18} aria-hidden /> Lecturas conjuntas</h2>
              {!data.readings.length && <p className="koa-muted mt-2">Pronto habrá una lectura conjunta.</p>}
              <ul className="mt-3 space-y-3">
                {data.readings.map((r, i) => (
                  <li key={i} className="border-t border-border pt-3">
                    <p className="font-semibold break-words">{r.title} <span className="koa-muted font-normal">· {r.author}</span></p>
                    <p className="koa-muted text-sm">{r.chapters} capítulos{r.goal ? ` · ${r.goal}` : ""}</p>
                  </li>
                ))}
              </ul>
            </section>
            {error && <ErrorNotice>{error}</ErrorNotice>}
            {code ? (
              signedIn ? (
                <Button disabled={busy} onClick={() => void join()}>Unirme al club</Button>
              ) : (
                <Link
                  to="/auth"
                  className="koa-button inline-flex"
                  onClick={() => sessionStorage.setItem(PENDING_CLUB_KEY, JSON.stringify({ slug, code }))}
                >
                  Inicia sesión para unirte
                </Link>
              )
            ) : (
              <p className="koa-muted text-sm">Para unirte necesitas el enlace de invitación que comparte la editorial.</p>
            )}
          </article>
        )}
      </div>
    </main>
  );
}
