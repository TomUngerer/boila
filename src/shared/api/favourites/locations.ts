import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { flip } from "../likes"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export const useMeFavouriteLocationsList = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["favourite_locations", "me"],
		queryFn: async () => (userId ? await q(api.likes.myIds, { kind: "locations", mode: "favourite" }) : []),
		enabled: !!userId,
	})
}

export const useUserFavouriteLocationsList = (userId: string | null, limit = 10) => {
	const { language } = useStrings()
	return useQuery({
		queryKey: ["favourite_locations", userId],
		queryFn: () => q(api.likes.userList, { kind: "locations", mode: "favourite", userId: userId as any, limit, language }) as Promise<any[]>,
		enabled: !!userId,
	})
}

export const useToggleUserFavouriteLocation = () => {
	const queryClient = useQueryClient()
	const { userId } = useAuth()
	return useMutation({
		async mutationFn({ locationId, isFavourite }: { locationId: number; isFavourite: boolean }) {
			if (!userId) throw new Error("User not authenticated")
			await m(api.likes.toggle, { kind: "locations", mode: "favourite", num: Number(locationId), isOn: isFavourite })
		},
		onMutate: ({ locationId, isFavourite }) => flip(queryClient, ["favourite_locations", "me"], Number(locationId), isFavourite),
		onSettled: () => queryClient.invalidateQueries({ queryKey: ["favourite_locations", "me"] }),
	})
}

export const useIsLocationFavourited = (locationId: number) => {
	const { data, isLoading } = useMeFavouriteLocationsList()
	return {
		isFavourited: data?.includes(locationId) || false,
		isLoading,
	}
}
