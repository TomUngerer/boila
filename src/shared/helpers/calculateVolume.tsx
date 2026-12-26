export function calculateVolume(units: number, abv: number) {
	const volume = units / (abv * 0.789)
	return volume
}
