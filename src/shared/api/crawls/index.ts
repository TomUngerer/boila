import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

type Filter =
	| { kind: "all"; includesMe: boolean }
	| { kind: "byUser"; userId: any }
	| { kind: "byIds"; ids: number[] }
	| { kind: "featured" }

const list = async (filter: Filter, limit: number, offset = 0) =>
	(await q(api.crawls.crawlList, { filter: filter as any, limit, offset })) as { crawls: any[]; nextCursor: number | null; totalCount: number }

const infinite = (filter: Filter, pageSize: number) => ({
	queryFn: ({ pageParam = 0 }: { pageParam?: number }) => list(filter, pageSize, pageParam),
	initialPageParam: 0,
	getNextPageParam: (lastPage: { nextCursor: number | null }) => lastPage.nextCursor,
})

export const useCrawl = (crawlId: number) => {
	return useQuery({
		queryKey: ["crawls", `crawl_${crawlId}`],
		queryFn: async () => {
			const c = await q(api.crawls.crawl, { id: Number(crawlId) })
			if (!c) throw new Error("Crawl not found")
			return c as any
		},
		enabled: !!crawlId,
	})
}

export const useCrawlList = (max = 9, includesMe = false) => {
	return useQuery({
		queryKey: ["crawls", "list", max, includesMe],
		queryFn: async () => (await list({ kind: "all", includesMe }, max)).crawls,
	})
}

export const useInfiniteCrawlList = (pageSize = 10, includesMe = false) => {
	return useInfiniteQuery({
		queryKey: ["crawls", "list", "infinite", pageSize, includesMe],
		...infinite({ kind: "all", includesMe }, pageSize),
	})
}

export const useCrawlListByUserId = (userId: string | null, max = 9) => {
	return useQuery({
		queryKey: ["crawls", "list", `user_${userId}`, max],
		queryFn: async () => (await list({ kind: "byUser", userId }, max)).crawls,
		enabled: !!userId,
	})
}

export const useInfiniteCrawlListByUserId = (userId: string | null, pageSize = 10) => {
	return useInfiniteQuery({
		queryKey: ["crawls", "list", "infinite", `user_${userId}`, pageSize],
		...infinite({ kind: "byUser", userId }, pageSize),
		enabled: !!userId,
	})
}

export const useCrawlListByIds = (crawlIds: number[] = []) => {
	return useQuery({
		queryKey: ["crawls", "list", crawlIds],
		queryFn: async () => (await list({ kind: "byIds", ids: crawlIds.map(Number) }, 1000)).crawls,
	})
}

export const useInfiniteCrawlListByIds = (crawlIds: number[], pageSize = 10) => {
	return useInfiniteQuery({
		queryKey: ["crawls", "list", "infinite", crawlIds, pageSize],
		...infinite({ kind: "byIds", ids: (crawlIds ?? []).map(Number) }, pageSize),
	})
}

const crawlFields = (d: any) => ({
	title: d.title,
	excerpt: d.excerpt,
	description: d.description,
	image: d.image,
	location_ids: d.location_ids ? d.location_ids.map(Number) : undefined,
	is_featured: d.is_featured,
})

export const useInsertCrawl = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(newData: any) {
			return await m(api.crawls.insertCrawl, crawlFields(newData))
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["crawls"] })
		},
	})
}

export const useUpdateCrawl = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(updatedData: any) {
			await m(api.crawls.updateCrawl, { id: Number(updatedData.id), ...crawlFields(updatedData) })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["crawls"] })
		},
	})
}

export const useDeleteCrawl = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(id: number) {
			await m(api.crawls.deleteCrawl, { id: Number(id) })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["crawls"] })
		},
	})
}

export const useFeaturedCrawls = (max = 9) => {
	return useQuery({
		queryKey: ["crawls", "list", "featured", max],
		queryFn: async () => (await list({ kind: "featured" }, max)).crawls,
	})
}

export const useInfiniteFeaturedCrawls = (pageSize = 10) => {
	return useInfiniteQuery({
		queryKey: ["crawls", "list", "infinite", "featured", pageSize],
		...infinite({ kind: "featured" }, pageSize),
	})
}

/** Unused by the Convex port; kept so imports keep working. */
export const useAuthUserId = () => useAuth().userId
