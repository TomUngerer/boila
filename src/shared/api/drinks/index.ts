import useStrings from "@/constants/strings"
import { api, m, q } from "@/lib/convex"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { type DrinkType } from "./drink_type"
import { type Country } from "../countries"
import { type Attribute } from "../attributes/attributes"

export type Drink = {
	id: number
	name: string
	alcohol_percentage: number
	updated_at: string
	attributes: Attribute[]
	subtype: DrinkType
	type: DrinkType
	country: Country
	brewery: string
}

export const useDrink = (id: number | null) => {
	const { language } = useStrings()
	return useQuery<Drink, Error>({
		queryKey: ["drinks", id, language],
		queryFn: async () => {
			const d = await q(api.catalog.drink, { id: Number(id), language })
			if (!d) throw new Error("Drink not found")
			return d as unknown as Drink
		},
		enabled: !!id,
	})
}

export const useDrinkList = () => {
	const { language } = useStrings()
	return useQuery<Drink[], Error>({
		queryKey: ["drinks", language],
		queryFn: () => q(api.catalog.drinkList, { language }) as unknown as Promise<Drink[]>,
	})
}

export const useDrinkCount = () => {
	return useQuery({
		queryKey: ["drinks", "count"],
		queryFn: () => q(api.catalog.drinkCount, {}),
	})
}

export const useInsertDrink = () => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(data: any) {
			return await m(api.catalog.insertDrink, data)
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["drinks"] })
		},
	})
}

export const useUpdateDrink = (id: number) => {
	const queryClient = useQueryClient()
	return useMutation({
		async mutationFn(data: any) {
			await m(api.catalog.updateDrink, { ...data, id: Number(id) })
		},
		async onSuccess() {
			await queryClient.invalidateQueries({ queryKey: ["drinks", id] })
		},
	})
}

/** Kept for screens that format lists themselves: Convex already returns this shape. */
export function formatDrinks(drinks: any[]) {
	return drinks ?? []
}
