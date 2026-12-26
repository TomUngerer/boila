export function calculateUnits(ml: number, abv: number) {
	const units = ((ml * abv) / 1000) * 0.789
	return Math.round((units + Number.EPSILON) * 10) / 10
}
