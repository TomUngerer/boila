import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"
import { type Drink } from "."
import useStrings from "@/constants/strings"

export const useDrinkListByLocation = (locationId: number | undefined) => {
	const { language } = useStrings()
	return useQuery<Drink[], Error>({
		queryKey: ["location_drinks", locationId, language],
		queryFn: async () => {
			if (!locationId) return []
			return (await q(api.catalog.drinksByLocation, { locationId: Number(locationId), language })) as unknown as Drink[]
		},
		enabled: !!locationId,
	})
}
