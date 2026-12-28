import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getSessionUser } from "@/lib/session-user";
import type { Completion } from "@/components/ReadingJournal";

type Client = { from: (t: string) => any; rpc: (fn: string, args: object) => Promise<{ error: { message: string; code?: string } | null }> };
const client = supabase as unknown as Client;
// La base aún no tiene la migración 0026: se usa la meta única del perfil.
const missing = (e: { message?: string; code?: string } | null) => !!e && /PGRST20|42P01|42883|schema cache|does not exist/i.test(`${e.code ?? ""} ${e.message ?? ""}`);

export const goalKey = ["koa-goals"] as const;
/** Metas por año. `legacy` indica que la base de datos todavía guarda una sola meta. */
export function useGoals() {
  return useQuery({ queryKey: goalKey, staleTime: 60_000, queryFn: async () => {
    const { data: u } = await getSessionUser();
    if (!u.user) return null;
    const [goals, profile] = await Promise.all([
      client.from("reader_goals").select("year,goal").order("year"),
      supabase.from("profiles").select("reading_goal").eq("id", u.user.id).maybeSingle(),
    ]);
    if (goals.error && !missing(goals.error)) throw goals.error;
    const base = profile.data?.reading_goal ?? 12;
    return { legacy: Boolean(goals.error), goals: (goals.data ?? []) as { year: number; goal: number }[], base, since: u.user.created_at ?? null, userId: u.user.id };
  } });
}
export async function saveGoal(year: number, goal: number, userId: string) {
  const { error } = await client.rpc("set_reading_goal", { p_year: year, p_goal: goal });
  if (!error) return;
  if (!missing(error)) throw error;
  const legacy = await supabase.from("profiles").update({ reading_goal: goal }).eq("id", userId);
  if (legacy.error) throw legacy.error;
}

export function useCompleted() {
  return useQuery({ queryKey: ["koa-completed"], queryFn: async () => {
    const all: Completion[] = [];
    for (let from = 0; ; from += 500) {
      const { data, error } = await supabase.from("completed_readings").select("*").order("finished_at", { ascending: false }).order("book_id").order("cycle").range(from, from + 499);
      if (error) throw error;
      all.push(...data);
      if (data.length < 500) return all;
    }
  } });
}
