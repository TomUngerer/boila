import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export type LocationType = {
	id: number
	name: string
	name_fr: string
}

export const useLocationTypeList = () => {
	const { language } = useStrings()
	return useQuery<LocationType[], Error>({
		queryKey: ["location_types", language],
		queryFn: () => q(api.catalog.locationTypeList, { language }) as unknown as Promise<LocationType[]>,
	})
}

export const useInsertLocationType = () => {
	const { language } = useStrings()
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(data: any) {
			return await m(api.catalog.insertLocationType, { name: data.name, name_fr: data.name_fr ?? null, language })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["location_types"] })
		},
	})
}

export function formatLocationType(type: LocationType, language: string) {
	return {
		id: type.id,
		name: language === "fr" && type.name_fr ? type.name_fr : type.name,
	}
}
