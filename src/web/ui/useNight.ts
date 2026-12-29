import { useMemo } from "react";
import { useDrinkList } from "@/api/drinks";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useUserWellbeingHistory } from "@/api/wellbeing";
import { calculateUnits } from "@/helpers/calculateUnits";
import { limitsFrom } from "@/helpers/limits";
import { thisDay } from "@/helpers/night";
import { useAuth } from "@/providers/AuthProvider";
import { usePendingDrinks } from "./pendingDrinks";
import { TOMBSTONE } from "./stickMan";

/** The mornings after a drink it takes to know you; one odd night isn't enough. */
const ENOUGH = 5;

/** Tonight's units, drinks still waiting for signal included, and the amounts that left you groggy (or worse) before.
 * `full`: the units a full life bar stands for; `own`: whether that comes from your own mornings.
 * Until there are enough of those it follows the menu's stick man, a step for each of his stages; so does a limit past
 * his tombstone, which is a mistyped drink. */
export function useNight() {
  const { userId } = useAuth();
  const { data: history, isPending } = useUserWellbeingHistory();
  const { data: tonight } = useUserVisitStatsByPeriod(userId, thisDay(), "day");
  const { data: all } = useDrinkList();
  const pending = usePendingDrinks();
  const limits = useMemo(() => limitsFrom(history ?? []), [history]);
  const waiting = pending.reduce((n, p) => n + calculateUnits(p.ml, Number((all as any[] | undefined)?.find((d) => Number(d.id) === p.drink_id)?.alcohol_percentage ?? 0)), 0);
  const own = !!limits.length && limits[0].units <= TOMBSTONE && (history ?? []).filter((n) => n.units > 0).length >= ENOUGH;
  return { limits, own, full: own ? limits[0].units : TOMBSTONE, had: tonight ? Math.round((tonight.totalUnits + waiting) * 10) / 10 : undefined, ready: !!tonight && !isPending };
}
