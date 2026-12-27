import { api, mNow } from "@/lib/convex"
import { useMutation, useQueryClient } from "@tanstack/react-query"

export const useUpdateUserVisitAttendees = () => {
	const queryClient = useQueryClient()
	return useMutation({
		networkMode: "always",
		async mutationFn({ visitId, newAttendeeIds }: { visitId: string; newAttendeeIds: any[] }) {
			await mNow(api.visits.updateAttendees, { visitId: visitId as any, newAttendeeIds: (newAttendeeIds ?? []).map(String) as any })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["user_visits"] })
		},
	})
}
