import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

/** Everyone's visits and visitors here, as numbers only. */
export const usePlaceTotals = (locationId: number) =>
	useQuery({
		queryKey: ["user_visit_drinks", "place_totals", locationId],
		queryFn: () => q(api.visits.placeTotals, { locationId }),
		enabled: !!locationId,
	})

export const useVisitListByLocation = (locationId: number) => {
	return useQuery({
		queryKey: ["user_visit_drinks", `location-${locationId}`],
		queryFn: () => q(api.visits.visitsByLocation, { locationId: Number(locationId) }) as Promise<any[]>,
		enabled: !!locationId,
	})
}
