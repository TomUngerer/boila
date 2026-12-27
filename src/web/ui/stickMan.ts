import { useUserVisitCurrent } from "@/api/visits";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";

/** A pint at 5%. Counted in units, so wine and spirits take their toll too. */
const PINT_UNITS = 2;
const STATES = [
  { pints: 8, icon: "tombstone" },
  { pints: 6, icon: "person-dead" },
  { pints: 4, icon: "person-crawling" },
  { pints: 2, icon: "person-dancing" },
];

export const stickManFor = (units: number) => STATES.find((s) => units >= s.pints * PINT_UNITS)?.icon ?? "person-walking";

/** The menu's stick man: the more you've had today, the worse off he is. */
export function useStickMan(userId: string) {
  const { data: today } = useUserVisitStatsByPeriod(userId, new Date(), "day");
  const { data: visit } = useUserVisitCurrent(userId);
  // The visit too: past midnight, a night that started yesterday still counts.
  return stickManFor(Math.max(today?.totalUnits ?? 0, visit?.totalUnits ?? 0));
}
