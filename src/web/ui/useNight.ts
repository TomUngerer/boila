import { useMemo } from "react";
import { useDrinkList } from "@/api/drinks";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useUserWellbeingHistory } from "@/api/wellbeing";
import { calculateUnits } from "@/helpers/calculateUnits";
import { limitsFrom } from "@/helpers/limits";
import { thisDay } from "@/helpers/night";
import { useAuth } from "@/providers/AuthProvider";
import { usePendingDrinks } from "./pendingDrinks";

/** Tonight's units, drinks still waiting for signal included, and the amounts that left you groggy (or worse) before. */
export function useNight() {
  const { userId } = useAuth();
  const { data: history, isPending } = useUserWellbeingHistory();
  const { data: tonight } = useUserVisitStatsByPeriod(userId, thisDay(), "day");
  const { data: all } = useDrinkList();
  const pending = usePendingDrinks();
  const limits = useMemo(() => limitsFrom(history ?? []), [history]);
  const waiting = pending.reduce((n, p) => n + calculateUnits(p.ml, Number((all as any[] | undefined)?.find((d) => Number(d.id) === p.drink_id)?.alcohol_percentage ?? 0)), 0);
  return { limits, had: tonight ? Math.round((tonight.totalUnits + waiting) * 10) / 10 : undefined, ready: !!tonight && !isPending };
}
