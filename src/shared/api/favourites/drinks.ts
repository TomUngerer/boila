import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { flip } from "../likes"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export const useMeFavouriteDrinksList = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["favourite_drinks", "me"],
		queryFn: async () => (userId ? await q(api.likes.myIds, { kind: "drinks", mode: "favourite" }) : []),
		enabled: !!userId,
	})
}

export const useUserFavouriteDrinksList = (userId: string | null, limit = 10) => {
	const { language } = useStrings()
	return useQuery({
		queryKey: ["favourite_drinks", userId, language],
		queryFn: () => q(api.likes.userList, { kind: "drinks", mode: "favourite", userId: userId as any, limit, language }) as Promise<any[]>,
		enabled: !!userId,
	})
}

export const useToggleUserFavouriteDrink = () => {
	const queryClient = useQueryClient()
	const { userId } = useAuth()
	return useMutation({
		async mutationFn({ drinkId, isFavourite }: { drinkId: number; isFavourite: boolean }) {
			if (!userId) throw new Error("User not authenticated")
			await m(api.likes.toggle, { kind: "drinks", mode: "favourite", num: Number(drinkId), isOn: isFavourite })
		},
		onMutate: ({ drinkId, isFavourite }) => flip(queryClient, ["favourite_drinks", "me"], Number(drinkId), isFavourite),
		onSettled: () => queryClient.invalidateQueries({ queryKey: ["favourite_drinks", "me"] }),
	})
}

export const useIsDrinkFavourited = (drinkId: number) => {
	const { data, isLoading } = useMeFavouriteDrinksList()
	return {
		isFavourited: data?.includes(drinkId) || false,
		isLoading,
	}
}
