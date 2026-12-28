import { useMemo } from "react";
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
