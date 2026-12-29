import { api, m, q } from "@/lib/convex"
import { useAuth } from "@/providers/AuthProvider"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { format } from "date-fns"

export const useWellbeing = (date: string) => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["wellbeing", date],
		queryFn: () => q(api.wellbeing.forDate, { date: date ?? null }),
		enabled: !!date && !!userId,
	})
}

export const useInsertWellbeing = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(insert: any) {
			return await m(api.wellbeing.insert, {
				date: insert.date,
				state: Number(insert.state),
				units: insert.units ?? null,
				comment: insert.comment ?? null,
			})
		},
		async onSuccess(_, newWellbeingState) {
			await queryClient.invalidateQueries({ queryKey: ["wellbeing", newWellbeingState.date] })
			await queryClient.invalidateQueries({ queryKey: ["wellbeingHistory"] })
		},
	})
}

export const useUpdateWellbeing = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(insert: any) {
			return await m(api.wellbeing.update, {
				id: Number(insert.id),
				state: insert.state !== undefined ? Number(insert.state) : undefined,
				comment: insert.comment,
				units: insert.units,
			})
		},
		async onSuccess(_, newWellbeingState) {
			await queryClient.invalidateQueries({ queryKey: ["wellbeing", newWellbeingState.date] })
			await queryClient.invalidateQueries({ queryKey: ["wellbeingHistory"] })
		},
	})
}

export const useDeleteWellbeing = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn({ date }: any) {
			await m(api.wellbeing.remove, { date: format(new Date(date), "dd/MM/yyyy") })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["wellbeing"] })
			await queryClient.invalidateQueries({ queryKey: ["wellbeingHistory"] })
		},
	})
}

export const useUserWellbeingHistory = () => {
	const { userId } = useAuth()
	return useQuery({
		queryKey: ["wellbeingHistory", userId],
		queryFn: () => q(api.wellbeing.history, {}),
		enabled: !!userId,
	})
}
