import useStrings from "@/constants/strings"
import { countryName } from "@/helpers/countries"
import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"

export type Country = {
	id: number
	name: string
}

export const useCountryList = () => {
	const { language } = useStrings()
	return useQuery<Country[]>({
		queryKey: ["countries", language],
		queryFn: async () => (await q(api.catalog.countryList, { language })).map((c) => ({ ...c, name: countryName(c.name, language) })).sort((a, b) => a.name.localeCompare(b.name)),
	})
}
