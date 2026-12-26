import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { type LocationType } from "./location_type"
import { useSetSelectedLocation } from "../selected"

export type Location = {
	id: number
	name: string
	address: string | null
	city?: string | null
	postcode?: string | null
	wifi?: string | null
	website?: string | null
	instagram?: string | null
	latitude: number | null
	longitude: number | null
	attributes: number[]
	type: LocationType | null
	distance?: number
}

export const useLocation = (id: number | null) => {
	const { language } = useStrings()
	return useQuery<Location, Error>({
		queryKey: ["locations", id, language],
		queryFn: async () => {
			const data = await q(api.places.location, { id: Number(id), language })
			if (!data) throw new Error(`No location found with id: ${id}`)
			return data as unknown as Location
		},
		enabled: !!id,
	})
}

export const useLocationList = () => {
	const { language } = useStrings()
	return useQuery<Location[], Error>({
		queryKey: ["locations", language],
		queryFn: () => q(api.places.locationList, { language }) as unknown as Promise<Location[]>,
	})
}

export const useLocationCount = () => {
	return useQuery({
		queryKey: ["locations", "count"],
		queryFn: () => q(api.places.locationCount, {}),
	})
}

export const useLocationListByIds = (locationIds: number[]) => {
	const { language } = useStrings()
	return useQuery<Location[]>({
		queryKey: ["locations", language, locationIds],
		queryFn: () => q(api.places.locationListByIds, { ids: (locationIds ?? []).map(Number), language }) as unknown as Promise<Location[]>,
	})
}

export const useInsertLocation = () => {
	const { language } = useStrings()
	const queryClient = useQueryClient()
	const setSelectedLocation = useSetSelectedLocation()
	return useMutation<Location, Error, Location>({
		async mutationFn(data: Location) {
			return (await m(api.places.insertLocation, { data, language })) as unknown as Location
		},
		async onSuccess(newLocation) {
			await queryClient.invalidateQueries({ queryKey: ["locations"] })
			queryClient.setQueryData(["locations", newLocation.id], newLocation)
			setSelectedLocation({ id: newLocation.id, name: newLocation.name })
		},
	})
}

export const useUpdateLocation = (id: number | null) => {
	const { language } = useStrings()
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(data: Partial<Location>) {
			if (!id) throw new Error("No id provided for update")
			return (await m(api.places.updateLocation, { id: Number(id), data, language })) as unknown as Location
		},
		async onSuccess(updatedLocation) {
			await queryClient.invalidateQueries({ queryKey: ["locations", id] })
			queryClient.setQueryData(["locations", id], updatedLocation)
		},
	})
}
