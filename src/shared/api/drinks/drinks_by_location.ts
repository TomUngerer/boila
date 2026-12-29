import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data"
import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"
import { type Drink } from "."
import useStrings from "@/constants/strings"

/** What a place serves. At home or away: what's been logged there. */
export const useDrinkListByLocation = (locationId: number | undefined) => {
	const { language } = useStrings()
	return useQuery<Drink[], Error>({
		queryKey: ["location_drinks", locationId, language],
		queryFn: async () => {
			if (!locationId) return []
			if (locationId !== LOCATION_HOME_ID && locationId !== LOCATION_AWAY_ID) return (await q(api.menus.drinksAt, { place: Number(locationId), language })) as unknown as Drink[]
			return (await q(api.catalog.drinksByLocation, { locationId: Number(locationId), language })) as unknown as Drink[]
		},
		enabled: !!locationId,
	})
}
