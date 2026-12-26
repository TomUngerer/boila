import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export const useMeFavouriteCrawlsIds = (max = 9) => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["favourite_crawls"],
		queryFn: async () => (userId ? (await q(api.likes.myIds, { kind: "crawls", mode: "favourite" })).slice(0, max) : []),
		enabled: !!userId,
	})
}

export const useToggleUserFavouriteCrawl = () => {
	const queryClient = useQueryClient()
	const { userId } = useAuth()
	return useMutation({
		async mutationFn({ crawlId, isFavourite }: { crawlId: number; isFavourite: boolean }) {
			if (!userId) throw new Error("User not authenticated")
			await m(api.likes.toggle, { kind: "crawls", mode: "favourite", num: Number(crawlId), isOn: isFavourite })
		},
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["favourite_crawls"] })
		},
	})
}

export const useIsCrawlFavourited = (crawlId: number) => {
	const { data: favouriteCrawls, isLoading } = useMeFavouriteCrawlsIds()
	return {
		isFavourited: favouriteCrawls?.includes(crawlId) || false,
		isLoading,
	}
}
