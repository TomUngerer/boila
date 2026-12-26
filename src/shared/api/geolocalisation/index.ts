import { useQuery } from "@tanstack/react-query"

/** Address → coordinates with OpenStreetMap's Nominatim (no key needed). */
export const useCoordinatesFromAddress = (address: string | null, enabled = true) => {
	return useQuery({
		queryKey: ["geolocalisation", address],
		queryFn: async () => {
			if (!address) throw new Error("Address is required")
			const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`
			const response = await fetch(url, { headers: { Accept: "application/json" } })
			if (!response.ok) throw new Error("Failed to fetch geocoding data")
			const data = await response.json()
			if (!Array.isArray(data) || data.length === 0) throw new Error("No results found for the given address")
			return { latitude: Number(data[0].lat), longitude: Number(data[0].lon) }
		},
		enabled: enabled && !!address,
	})
}
