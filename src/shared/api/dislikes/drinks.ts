import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { flip } from "../likes"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export const useMeDislikedDrinksList = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["disliked_drinks", "me"],
		queryFn: async () => (userId ? await q(api.likes.myIds, { kind: "drinks", mode: "disliked" }) : []),
		enabled: !!userId,
	})
}

export const useUserDislikedDrinksList = (userId: string | null, limit = 10) => {
	const { language } = useStrings()
	return useQuery({
		queryKey: ["disliked_drinks", userId, language],
		queryFn: () => q(api.likes.userList, { kind: "drinks", mode: "disliked", userId: userId as any, limit, language }) as Promise<any[]>,
		enabled: !!userId,
	})
}

export const useToggleUserDislikedDrink = () => {
	const queryClient = useQueryClient()
	const { userId } = useAuth()
	return useMutation({
		async mutationFn({ drinkId, isDisliked }: { drinkId: number; isDisliked: boolean }) {
			if (!userId) throw new Error("User not authenticated")
			await m(api.likes.toggle, { kind: "drinks", mode: "disliked", num: Number(drinkId), isOn: isDisliked })
		},
		onMutate: ({ drinkId, isDisliked }) => flip(queryClient, ["disliked_drinks", "me"], Number(drinkId), isDisliked),
		onSettled: () => queryClient.invalidateQueries({ queryKey: ["disliked_drinks", "me"] }),
	})
}

export const useIsDrinkDisliked = (drinkId: number) => {
	const { data, isLoading } = useMeDislikedDrinksList()
	return {
		isDisliked: data?.includes(drinkId) || false,
		isLoading,
	}
}
