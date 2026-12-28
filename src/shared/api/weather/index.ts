import { useQuery } from "@tanstack/react-query"
import { useCoordinates } from "../geolocalisation/coords"

/** Open-Meteo needs no key. The answer is shaped like OpenWeatherMap's, which the screens read. */
const ICONS: [number[], string][] = [
	[[0], "01"],
	[[1], "02"],
	[[2], "03"],
	[[3], "04"],
	[[45, 48], "50"],
	[[51, 53, 55, 56, 57, 80, 81, 82], "09"],
	[[61, 63, 65, 66, 67], "10"],
	[[71, 73, 75, 77, 85, 86], "13"],
	[[95, 96, 99], "11"],
]

export const useWeather = () => {
	const { coords } = useCoordinates(false)
	return useQuery({
		queryKey: ["weather", coords],
		queryFn: async () => {
			if (!coords) return null
			const lat = coords.latitude.toFixed(2)
			const lon = coords.longitude.toFixed(2)
			const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day`)
			if (!response.ok) throw new Error("Failed to fetch weather data")
			const d = await response.json()
			const code = d.current?.weather_code ?? 0
			const icon = (ICONS.find(([codes]) => codes.includes(code))?.[1] ?? "01") + (d.current?.is_day ? "d" : "n")
			return { main: { temp: d.current?.temperature_2m ?? 0 }, weather: [{ icon, id: code, main: "", description: "" }] }
		},
		enabled: !!coords,
		staleTime: 10 * 60 * 1000,
	})
}
