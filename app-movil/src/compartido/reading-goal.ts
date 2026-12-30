// Copia de src/lib/reading-goal.ts. No editar aquí: cambia el original y ejecuta «npm run compartido».
import type { Completion } from "./completion";
import { localDay } from "./reading";

/** Lecturas terminadas con fecha conocida, en el día local del lector. */
export function finishedDays(completed: Pick<Completion, "finished_at">[]) {
  return completed.flatMap((c) => (c.finished_at ? [localDay(new Date(c.finished_at))] : []));
}
export const finishedInYear = (completed: Pick<Completion, "finished_at">[], year: number) =>
  finishedDays(completed).filter((d) => d.startsWith(`${year}-`)).length;

/** Meta sugerida a partir del año anterior: un paso más si la cumplió, algo alcanzable si no. */
export function suggestGoal(read: number, goal: number | null): number {
  if (!read) return goal ?? 12;
  if (goal === null || read >= goal) return Math.min(999, Math.max(read + 1, Math.round(read * 1.1)));
  return Math.max(1, Math.round((read + goal) / 2));
}

/** La pregunta de año nuevo es para quien ya leía aquí el año anterior y aún no eligió meta. */
export function shouldAskGoal(input: { year: number; goals: { year: number; goal: number }[]; since: string | null }) {
  if (input.goals.some((g) => g.year === input.year)) return false;
  return input.goals.some((g) => g.year < input.year) || (!!input.since && new Date(input.since).getFullYear() < input.year);
}
