import { useCallback, useMemo } from "react";
import { useMeBeenLocationsList } from "@/api/been/locations";
import { useMeDislikedDrinksList } from "@/api/dislikes/drinks";
import { useMeDislikedLocationsList } from "@/api/dislikes/locations";
import { useMeFavouriteDrinksList } from "@/api/favourites/drinks";
import { useMeFavouriteLocationsList } from "@/api/favourites/locations";
import { useUserVisitStats } from "@/api/visits/visit_stats";
import { useAuth } from "@/providers/AuthProvider";

/** Explore's filter on your own marks: liked, not for you, been there (or had it). */
export type Mine = "liked" | "not" | "done";
export const isMine = (x: unknown): x is Mine => x === "liked" || x === "not" || x === "done";

/** The ids behind each mark. */
export function useMine(kind: "drinks" | "locations"): Record<Mine, Set<number>> {
  const { userId } = useAuth();
  const { data: likedDrinks } = useMeFavouriteDrinksList();
  const { data: likedPlaces } = useMeFavouriteLocationsList();
  const { data: notDrinks } = useMeDislikedDrinksList();
  const { data: notPlaces } = useMeDislikedLocationsList();
  const { data: been } = useMeBeenLocationsList();
  const { data: stats } = useUserVisitStats(userId);
  return useMemo(() => {
    const set = (ids?: readonly (number | string)[]) => new Set((ids ?? []).map(Number));
    return kind === "drinks"
      ? { liked: set(likedDrinks), not: set(notDrinks), done: set(stats?.consumedDrinkIds) }
      : { liked: set(likedPlaces), not: set(notPlaces), done: set(been ? [...been.ticked, ...been.visited] : []) };
  }, [kind, likedDrinks, likedPlaces, notDrinks, notPlaces, been, stats]);
}

/**
 * How likely you are to want a drink, for the picker: liked (3), then had, the more often the higher (2 to 3), then the
 * rest (0); not for you is -1. `isLoading` until that's known, so no row moves under your thumb.
 */
export function useDrinkRank() {
  const { userId } = useAuth();
  const liked = useMeFavouriteDrinksList();
  const not = useMeDislikedDrinksList();
  const stats = useUserVisitStats(userId);
  const counts = useMemo(() => new Map((stats.data?.consumedDrinks ?? []).map((d) => [Number(d.id), Number(d.count)])), [stats.data]);
  const rank = useCallback((id: number) => {
    const n = counts.get(id) ?? 0;
    const often = n ? 1 - 1 / (n + 1) : 0; // 0 to 1, never quite 1
    if (liked.data?.includes(id)) return 3 + often;
    if (not.data?.includes(id)) return -1;
    return n ? 2 + often : 0;
  }, [liked.data, not.data, counts]);
  return { rank, isLoading: liked.isLoading || not.isLoading || stats.isLoading };
}
