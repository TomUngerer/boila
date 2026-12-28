import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { flip } from "../likes"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export const useMeDislikedLocationsList = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["disliked_locations", "me"],
		queryFn: async () => (userId ? await q(api.likes.myIds, { kind: "locations", mode: "disliked" }) : []),
		enabled: !!userId,
	})
}

export const useUserDislikedLocationsList = (userId: string | null, limit = 10) => {
	const { language } = useStrings()
	return useQuery({
		queryKey: ["disliked_locations", userId],
		queryFn: () => q(api.likes.userList, { kind: "locations", mode: "disliked", userId: userId as any, limit, language }) as Promise<any[]>,
		enabled: !!userId,
	})
}

export const useToggleUserDislikedLocation = () => {
	const queryClient = useQueryClient()
	const { userId } = useAuth()
	return useMutation({
		async mutationFn({ locationId, isDisliked }: { locationId: number; isDisliked: boolean }) {
			if (!userId) throw new Error("User not authenticated")
			await m(api.likes.toggle, { kind: "locations", mode: "disliked", num: Number(locationId), isOn: isDisliked })
		},
		onMutate: ({ locationId, isDisliked }) => flip(queryClient, ["disliked_locations", "me"], Number(locationId), isDisliked),
		onSettled: () => queryClient.invalidateQueries({ queryKey: ["disliked_locations", "me"] }),
	})
}

export const useIsLocationDisliked = (locationId: number) => {
	const { data, isLoading } = useMeDislikedLocationsList()
	return {
		isDisliked: data?.includes(locationId) || false,
		isLoading,
	}
}
