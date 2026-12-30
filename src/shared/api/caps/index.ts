import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

/** Has the Boilà cap: their corrections go live at once. */
export const useIsEditor = (user: string) =>
	useQuery({ queryKey: ["caps", "editor", user], queryFn: () => q(api.caps.isEditor, { user: user as any }), enabled: !!user })

/** Someone's bottle caps, newest first. Everyone can see them. */
export const useCaps = (user: string) =>
	useQuery({ queryKey: ["caps", user], queryFn: () => q(api.caps.of, { user: user as any }), enabled: !!user })
