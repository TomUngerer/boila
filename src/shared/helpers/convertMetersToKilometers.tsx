export function convertMetersToKilometers(meters: number | undefined) {
	if (!meters) return ""
	if (meters > 1000) {
		const kilometers = (meters / 1000).toFixed(2)
		return `(${kilometers}km away)`
	} else {
		return `(${meters}m away)`
	}
}
