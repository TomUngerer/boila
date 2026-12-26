import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export const useAllUserUsernames = () => {
	return useQuery({
		queryKey: ["all-usernames"],
		queryFn: () => q(api.people.allUsernames, {}),
	})
}
