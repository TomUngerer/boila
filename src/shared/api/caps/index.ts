import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

/** Someone's bottle caps, newest first. Everyone can see them. */
export const useCaps = (user: string) =>
	useQuery({ queryKey: ["caps", user], queryFn: () => q(api.caps.of, { user: user as any }), enabled: !!user })
