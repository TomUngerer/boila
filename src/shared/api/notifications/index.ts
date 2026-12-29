import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/providers/AuthProvider"

export type Notification = {
	id: string
	body: string
	kind: "follow" | "buddies" | "with" | "nearby" | "review" | "join" | "invite" | "edit_ok" | "edit_no" | "cheers" | "cheers_back" | null
	actor: string | null
	place: string | null
	/** "nearby": the place's id, the drink and how far it was (rounded to 100 m). */
	place_id: number | null
	drink: string | null
	metres: number | null
	/** "edit_ok", "edit_no": the drink it was about (or place_id), and why it wasn't kept. */
	drink_id: number | null
	reason: string | null
	created_at: string
	read: boolean
}

/** Your notifications, newest first; refreshed every minute for the menu's dot. */
export const useNotifications = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["notifications", userId],
		queryFn: () => q(api.people.notifications, {}) as Promise<Notification[]>,
		enabled: !!userId,
		refetchInterval: 60_000,
	})
}

export const useUnreadCount = () => {
	const { data = [] } = useNotifications()
	return data.filter((n) => !n.read).length
}

export const useMarkNotificationsRead = () => {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: () => m(api.people.markNotificationsRead, {}),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
	})
}

export const useDeleteNotification = () => {
	const { userId } = useAuth()
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: (id: string) => m(api.people.deleteNotification, { id: id as any }),
		onSuccess: (_, id) => {
			queryClient.setQueryData<Notification[]>(["notifications", userId], (all) => all?.filter((n) => n.id !== id))
		},
	})
}
