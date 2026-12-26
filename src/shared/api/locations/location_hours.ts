import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export const useLocationOpeningHours = (id: number | null) => {
	return useQuery({
		queryKey: ["opening_hours", `location_${id}`],
		queryFn: () => q(api.places.openingHours, { locationId: Number(id) }),
		enabled: !!id,
	})
}

export const useLocationHappyHours = (id: number | null) => {
	return useQuery({
		queryKey: ["happy_hours", `location_${id}`],
		queryFn: () => q(api.places.happyHours, { locationId: Number(id) }),
		enabled: !!id,
	})
}

const rows = (data: any[]) =>
	(data ?? []).map((item: any) => ({ open_time: item.open_time, close_time: item.close_time, days: item.days }))

export const useUpdateLocationOpeningHours = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn({ data, id }: { data: any; id: number }) {
			return await m(api.places.updateOpeningHours, { id: Number(id), data: rows(data) })
		},
		async onSuccess(id) {
			await queryClient.invalidateQueries({ queryKey: ["opening_hours", `location_${id}`] })
		},
	})
}

export const useUpdateLocationHappyHours = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn({ data, id }: { data: any; id: number }) {
			return await m(api.places.updateHappyHours, { id: Number(id), data: rows(data) })
		},
		async onSuccess(id) {
			await queryClient.invalidateQueries({ queryKey: ["happy_hours", `location_${id}`] })
		},
	})
}
