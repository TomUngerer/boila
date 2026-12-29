import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export type Attribute = {
	id: number
	name: string
	type: "drink" | "location"
	icon: string
	description?: string
}

/** Every amenity a place can have. */
export const usePlaceAttributes = () => {
	return useQuery<Attribute[]>({
		queryKey: ["attributes", "all"],
		queryFn: () => q(api.catalog.attributeList, {}) as Promise<Attribute[]>,
		select: (all) => all.filter((a) => a.type === "location"),
	})
}

export const useAttributeByIds = (ids: number[]) => {
	return useQuery<Attribute[]>({
		queryKey: ["attributes", ids],
		queryFn: () => q(api.catalog.attributesByIds, { ids: (ids ?? []).map(Number) }) as Promise<Attribute[]>,
	})
}
