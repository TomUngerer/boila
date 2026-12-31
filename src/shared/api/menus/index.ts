import { LIST_FRESH } from "@/constants/Data"
import useStrings from "@/constants/strings"
import { api, mNow, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

/** Where to find a drink; `confirmed_at`: the last time someone had it or added it there. */
export const usePlacesWith = (drink: number) => {
	const { language } = useStrings()
	return useQuery({
		queryKey: ["drink_places", drink, language],
		queryFn: () => q(api.menus.placesWith, { drink, language }) as Promise<any[]>,
		enabled: !!drink,
	})
}

/** How many places serve each drink, by its number. */
export const usePlaceCounts = () => {
	const { userId } = useAuth()
	return useQuery({ queryKey: ["drink_places", "counts"], queryFn: () => q(api.menus.placeCounts, {}), staleTime: LIST_FRESH, enabled: !!userId })
}

const useRefresh = () => {
	const queryClient = useQueryClient()
	return () => Promise.all(["location_drinks", "drink_places", "edits"].map((k) => queryClient.invalidateQueries({ queryKey: [k] })))
}

/** These are served there. */
export const useAddToMenu = () => {
	const refresh = useRefresh()
	return useMutation({
		networkMode: "always",
		mutationFn: (x: { place: number; drinks: number[] }) => mNow(api.menus.add, x),
		onSuccess: () => void refresh(),
	})
}

/** Not there any more; `gone: false` takes it back. */
export const useSetGone = () => {
	const refresh = useRefresh()
	return useMutation({
		networkMode: "always",
		mutationFn: (x: { place: number; drink: number; gone: boolean }) => mNow(api.menus.setGone, x),
		onSuccess: () => refresh(),
	})
}
