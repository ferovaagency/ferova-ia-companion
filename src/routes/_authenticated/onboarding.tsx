import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { onboardingPicks } from "@/lib/onboarding.functions";
import { saveBingoWish } from "@/lib/creative.functions";
import KoaOnboarding, { GENRES, type OnboardingPick, type OnboardingResult } from "@/components/ui/koa-onboarding";
import { koaDb, userError } from "@/lib/koa-data";
import { currentUser } from "@/hooks/use-reader";
import { markOnboarded } from "@/lib/session-user";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/_authenticated/onboarding")({ head: () => ({ meta: [{ title: "Preferencias lectoras — Lee con Koa" }, { name: "description", content: "Elige tu ritmo y tus intereses de lectura." }, { property: "og:title", content: "Preferencias — Lee con Koa" }, { property: "og:description", content: "Tu próxima lectura empieza con tus gustos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }), component: Onboarding });
function Onboarding() {
  const navigate = useNavigate();
  const picksFn = useServerFn(onboardingPicks);
  const wishFn = useServerFn(saveBingoWish);
  const [defaults, setDefaults] = useState<Partial<OnboardingResult>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    void currentUser()
      .then(async (u) => {
        const { data } = await koaDb.from("reader_preferences").select("*").eq("user_id", u.id).maybeSingle();
        if (data) {
          const names = new Set(GENRES.map((g) => g.n));
          setDefaults({
            pace: data.pace,
            genres: data.moods.filter((m) => names.has(m)),
            themes: data.moods.filter((m) => !names.has(m)),
          });
        }
      })
      .catch((e) => setError(userError(e)));
  }, []);
  const loadPicks = useCallback(
    async (genres: string[], themes: string[]) => (await picksFn({ data: { genres, themes } })).picks,
    [picksFn],
  );
  const saveWish = useCallback(
    async (pick: OnboardingPick) => {
      await wishFn({ data: { catalogId: pick.book.catalog_id, title: pick.book.title, author: pick.book.author } });
    },
    [wishFn],
  );
  async function save(destination: "/discover" | "/library", result?: OnboardingResult) {
    setBusy(true);
    setError("");
    try {
      const u = await currentUser();
      if (result) {
        const { error } = await koaDb.from("reader_preferences").upsert({
          user_id: u.id,
          pace: result.pace,
          moods: [...result.genres, ...result.themes],
          onboarding_version: 2,
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
      }
      const { error } = await supabase
        .from("profiles")
        .update({ onboarding_finished_at: new Date().toISOString() })
        .eq("id", u.id);
      if (error) throw error;
      markOnboarded(u.id);
      await navigate({ to: destination });
    } catch (e) {
      setError(userError(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="py-2 sm:py-6">
      <KoaOnboarding
        defaultValues={defaults}
        loadPicks={loadPicks}
        saveWish={saveWish}
        busy={busy}
        error={error}
        onFinish={(result, destination) => void save(destination, result)}
        onSkip={() => void save("/discover")}
      />
    </div>
  );
}
