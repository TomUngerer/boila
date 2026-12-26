import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export interface FriendGroup {
	id: string
	created_at: string
	user_id: string
	friend_ids: string[]
	title: string
}

export const useFriendGroupsByUser = (userId: any) => {
	return useQuery({
		queryKey: ["friend_groups"],
		queryFn: () => q(api.people.groupsByUser, { userId: userId ?? null }),
		enabled: !!userId,
	})
}

export const useFriendGroup = (id: any) => {
	return useQuery({
		queryKey: ["friend_groups", id],
		queryFn: async () => {
			const g = await q(api.people.group, { id: Number(id) })
			if (!g) throw new Error("Group not found")
			return g
		},
		enabled: !!id,
	})
}

export const useInsertFriendGroup = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(data: any) {
			return await m(api.people.insertGroup, { title: data.title ?? "", friend_ids: (data.friend_ids ?? []) as any })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["friend_groups"] })
		},
	})
}

export const useUpdateFriendGroup = (id: any) => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(data: any) {
			await m(api.people.updateGroup, { id: Number(id), title: data.title, friend_ids: data.friend_ids })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["friend_groups"] })
		},
	})
}

export const useDeleteFriendGroup = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(id: string) {
			await m(api.people.deleteGroup, { id: Number(id) })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["friend_groups"] })
		},
	})
}
