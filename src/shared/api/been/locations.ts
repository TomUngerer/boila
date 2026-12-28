import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

/** Places you've ticked as been (checking in counts on its own; see the place page). */
export const useMeBeenLocationsList = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["been_locations", "me"],
		queryFn: async () => (userId ? await q(api.likes.beenIds, {}) : { ticked: [], visited: [] }),
		enabled: !!userId,
	})
}

export const useToggleUserBeenLocation = () => {
	const queryClient = useQueryClient()
	const { userId } = useAuth()
	return useMutation({
		async mutationFn({ locationId, isBeen }: { locationId: number; isBeen: boolean }) {
			if (!userId) throw new Error("User not authenticated")
			await m(api.likes.toggle, { kind: "locations", mode: "been", num: Number(locationId), isOn: isBeen })
		},
		// Ticked at once, before the server answers.
		onMutate: async ({ locationId, isBeen }) => {
			const queryKey = ["been_locations", "me"]
			await queryClient.cancelQueries({ queryKey })
			queryClient.setQueryData<{ ticked: number[]; visited: number[] }>(queryKey, (been = { ticked: [], visited: [] }) => ({
				...been,
				ticked: isBeen ? been.ticked.filter((i) => i !== Number(locationId)) : [...been.ticked, Number(locationId)],
			}))
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: ["been_locations", "me"] }),
	})
}

export const useIsLocationBeen = (locationId: number) => {
	const { data, isLoading } = useMeBeenLocationsList()
	return {
		/** Ticked by hand (can be unticked). */
		isBeen: data?.ticked.includes(locationId) || false,
		/** Checked in here at some point: counts as been on its own. */
		hasVisited: data?.visited.includes(locationId) || false,
		isLoading,
	}
}
