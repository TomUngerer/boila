import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export const useVisitListByLocation = (locationId: number) => {
	return useQuery({
		queryKey: ["user_visit_drinks", `location-${locationId}`],
		queryFn: () => q(api.visits.visitsByLocation, { locationId: Number(locationId) }) as Promise<any[]>,
		enabled: !!locationId,
	})
}
