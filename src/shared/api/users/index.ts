import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export const useUser = (username: string | null) => {
	return useQuery({
		queryKey: ["users", username],
		queryFn: async () => {
			if (!username) return null
			const user = await q(api.people.user, { username })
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
