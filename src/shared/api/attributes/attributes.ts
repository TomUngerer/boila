import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export type Attribute = {
	id: number
	name: string
	type: "drink" | "location"
	icon: string
	description?: string
}

export const useAttributesList = () => {
	return useQuery<Attribute[]>({
		queryKey: ["attributes"],
		queryFn: () => q(api.catalog.attributeList, {}) as Promise<Attribute[]>,
	})
}

export const useAttribute = (id: number) => {
	return useQuery<Attribute>({
		queryKey: ["attributes", id],
		queryFn: async () => {
			const a = await q(api.catalog.attribute, { id: Number(id) })
			if (!a) throw new Error("Attribute not found")
			return a as Attribute
		},
		enabled: !!id,
	})
}

export const useAttributeByIds = (ids: number[]) => {
	return useQuery<Attribute[]>({
		queryKey: ["attributes", ids],
		queryFn: () => q(api.catalog.attributesByIds, { ids: (ids ?? []).map(Number) }) as Promise<Attribute[]>,
	})
}
