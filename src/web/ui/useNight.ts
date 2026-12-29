import { useMemo } from "react";
import { useDrinkList } from "@/api/drinks";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useUserWellbeingHistory } from "@/api/wellbeing";
import { calculateUnits } from "@/helpers/calculateUnits";
import { limitsFrom } from "@/helpers/limits";
import { stepsFrom } from "@/helpers/steps";
import { thisDay } from "@/helpers/night";
import { useAuth } from "@/providers/AuthProvider";
import { usePendingDrinks } from "./pendingDrinks";
import { STAGES } from "./stickMan";

/**
 * Tonight's units, drinks still waiting for signal included, and the amounts that left you groggy (or worse) before.
 * `steps`: the units each of the life bar's five steps lasts to, great to awful. From your own mornings (`own`), or the
 * menu's stick man until there are enough of those.
 */
export function useNight() {
  const { userId } = useAuth();
  const { data: history, isPending } = useUserWellbeingHistory();
  const { data: tonight } = useUserVisitStatsByPeriod(userId, thisDay(), "day");
  const { data: all } = useDrinkList();
  const pending = usePendingDrinks();
  const limits = useMemo(() => limitsFrom(history ?? []), [history]);
  const waiting = pending.reduce((n, p) => n + calculateUnits(p.ml, Number((all as any[] | undefined)?.find((d) => Number(d.id) === p.drink_id)?.alcohol_percentage ?? 0)), 0);
  const mine = useMemo(() => stepsFrom(history ?? []), [history]);
  return { limits, own: !!mine, steps: mine ?? STAGES, had: tonight ? Math.round((tonight.totalUnits + waiting) * 10) / 10 : undefined, ready: !!tonight && !isPending };
}

/** What's left of the life bar (1 to 0) after so many units: each step is a fifth of it, however many units it lasts. */
export function lifeLeft(units: number, steps: number[]) {
  const i = steps.findIndex((s) => units < s);
  if (i < 0) return 0;
  const from = i ? steps[i - 1] : 0;
  return 1 - (i + (units - from) / (steps[i] - from)) / steps.length;
}
