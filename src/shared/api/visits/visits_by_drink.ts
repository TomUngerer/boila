import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export const useVisitListByDrink = (drinkId: number) => {
	return useQuery({
		queryKey: ["user_visit_drinks", `drink-${drinkId}`],
		queryFn: () => q(api.visits.visitsByDrink, { drinkId: Number(drinkId) }) as Promise<any[]>,
		enabled: !!drinkId,
	})
}
