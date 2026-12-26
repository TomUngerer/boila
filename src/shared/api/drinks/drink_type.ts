import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

export type DrinkType = {
	id: number
	name: string
}

export const useDrinkTypeList = () => {
	const { language } = useStrings()
	return useQuery({
		queryKey: ["drink_types", language],
		queryFn: () => q(api.catalog.drinkTypeList, { language }) as Promise<DrinkType[]>,
	})
}

export const useDrinkSubTypeList = () => {
	const { language } = useStrings()
	return useQuery({
		queryKey: ["drink_subtypes", language],
		queryFn: () => q(api.catalog.drinkSubtypeList, { language }) as Promise<DrinkType[]>,
	})
}

export const useInsertDrinkSubtype = () => {
	const queryClient = useQueryClient()
	const { language } = useStrings()
	return useMutation({
		async mutationFn(data: any) {
			return await m(api.catalog.insertDrinkSubtype, {
				name: data.name,
				name_fr: data.name_fr ?? null,
				drink_type: data.drink_type ?? null,
				language,
			})
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["drink_subtypes", language] })
		},
	})
}
