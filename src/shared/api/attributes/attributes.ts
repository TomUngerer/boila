import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export type Attribute = {
	id: number
	name: string
	type: "drink" | "location"
	icon: string
	description?: string
}

export const useAttributeByIds = (ids: number[]) => {
	return useQuery<Attribute[]>({
		queryKey: ["attributes", ids],
		queryFn: () => q(api.catalog.attributesByIds, { ids: (ids ?? []).map(Number) }) as Promise<Attribute[]>,
	})
}
