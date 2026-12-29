import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

/** `code`: from their invite link; the answer's `invites` says if it still makes you buddies. */
export const useUser = (username: string | null, code?: string) => {
	return useQuery({
		queryKey: code ? ["users", username, code] : ["users", username],
		queryFn: async () => {
			if (!username) return null
			const user = await q(api.people.user, { username, ...(code ? { code } : {}) })
			if (!user) throw new Error("No one has that username.")
			return user
		},
		enabled: !!username,
	})
}

export const useUserList = () => {
	return useQuery({
		queryKey: ["users"],
		queryFn: () => q(api.people.userList, {}),
	})
}
