import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/providers/AuthProvider"

export type Notification = {
	id: string
	body: string
	kind: "follow" | "with" | null
	actor: string | null
	place: string | null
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
