import { thisDay } from "@/helpers/night";
import { useUserVisitCurrent } from "@/api/visits";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";

/** A pint at 5%. Counted in units, so wine and spirits take their toll too. */
const PINT_UNITS = 2;
const STATES: { pints: number; icon: string; mirrored?: boolean }[] = [
  { pints: 10, icon: "tombstone" },
  { pints: 8, icon: "person-dead" },
  { pints: 6, icon: "person-crawling" },
  { pints: 4, icon: "person-dancing", mirrored: true },
  { pints: 2, icon: "person-dancing" },
  { pints: 0, icon: "person-walking" },
];

/** From here he's a tombstone: five stages of the same length before it, like the life bar's five steps. */
export const TOMBSTONE = STATES[0].pints * PINT_UNITS;

export const stickManFor = (units: number) => STATES.find((s) => units >= s.pints * PINT_UNITS)!;

/** The menu's stick man: the more you've had today, the worse off he is. */
export function useStickMan(userId: string) {
  const { data: today } = useUserVisitStatsByPeriod(userId, thisDay(), "day");
  const { data: visit } = useUserVisitCurrent(userId);
  return stickManFor(Math.max(today?.totalUnits ?? 0, visit?.totalUnits ?? 0));
}
