import useStrings from "@/constants/strings"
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
		queryFn: () => q(api.catalog.countryList, { language }),
	})
}
