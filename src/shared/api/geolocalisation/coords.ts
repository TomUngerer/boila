import { useEffect, useState } from "react"

/** Marseille's Vieux-Port, used when the browser won't share a position. */
const MARSEILLE = { latitude: 43.2951, longitude: 5.3741, accuracy: 0 }

export function useCoordinates() {
	const [location, setLocation] = useState<any>(null)
	const [isLoading, setIsLoading] = useState(true)
	const [isError, setIsError] = useState(false)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		;(async () => {
			try {
				const location = await new Promise<GeolocationPosition>((resolve, reject) => {
					if (!navigator.geolocation) return reject(new Error("This browser can't share a location"))
					navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 })
				})
				setLocation(location)
				setIsLoading(false)
			} catch (error) {
				setIsError(true)
				// A refusal or timeout is a GeolocationPositionError, not an Error.
				setError((error as { message?: string })?.message ?? "No location")
				setIsLoading(false)
			}
		})()
	}, [])

	// No position from the browser: use Marseille quietly rather than show an error.
	if (!location && !isLoading) return { coords: MARSEILLE, isLoading, isError: false, error: null }
	return { coords: location?.coords || null, isLoading, isError, error }
}
