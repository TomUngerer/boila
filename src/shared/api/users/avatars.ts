import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export const useAvatar = (id: string | null) => {
	return useQuery({
		queryKey: ["avatars", id],
		queryFn: async () => (id ? await q(api.people.avatar, { userId: id as any }) : null),
		enabled: !!id,
	})
}
