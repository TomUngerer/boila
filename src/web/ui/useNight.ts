import { useMemo } from "react";
import { useDrinkList } from "@/api/drinks";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useUserWellbeingHistory } from "@/api/wellbeing";
import { calculateUnits } from "@/helpers/calculateUnits";
import { limitsFrom } from "@/helpers/limits";
import { thisDay } from "@/helpers/night";
import { useAuth } from "@/providers/AuthProvider";
import { usePendingDrinks } from "./pendingDrinks";

/** With no rough mornings to go by yet: the most in a day advised in France (Santé publique France), in units of 10 g. */
const ADVISED = 2;
/** Over this (about five pints), a limit of your own is a mistyped drink or too much to call "full": the advice stands. */
const MOST = 12;

/** Tonight's units, drinks still waiting for signal included, and the amounts that left you groggy (or worse) before.
 * `full`: the units a full life bar stands for; `own`: whether that comes from your own mornings. */
export function useNight() {
  const { userId } = useAuth();
  const { data: history, isPending } = useUserWellbeingHistory();
  const { data: tonight } = useUserVisitStatsByPeriod(userId, thisDay(), "day");
  const { data: all } = useDrinkList();
  const pending = usePendingDrinks();
  const limits = useMemo(() => limitsFrom(history ?? []), [history]);
  const waiting = pending.reduce((n, p) => n + calculateUnits(p.ml, Number((all as any[] | undefined)?.find((d) => Number(d.id) === p.drink_id)?.alcohol_percentage ?? 0)), 0);
  const own = !!limits.length && limits[0].units <= MOST;
  return { limits, own, full: own ? limits[0].units : ADVISED, had: tonight ? Math.round((tonight.totalUnits + waiting) * 10) / 10 : undefined, ready: !!tonight && !isPending };
}
