type Night = { state: number; units: number }
export type Limit = { state: number; units: number }

const GROGGY = 3
const AWFUL = 5

/**
 * From how many units you've felt at least this bad the next day: the amount that best splits your good mornings from
 * your bad ones, so one odd night doesn't set it. Null when your nights don't show any (or warning would be wrong as often as not).
 */
function limitFor(nights: Night[], state: number): Limit | null {
	const bad = nights.filter((n) => n.state >= state)
	let best: Limit | null = null
	let misses = bad.length // never warning misses every bad morning
	for (const units of [...new Set(bad.map((n) => n.units))].sort((a, b) => a - b)) {
		const wrong = nights.filter((n) => (n.units >= units) !== (n.state >= state)).length
		if (wrong < misses) {
			misses = wrong
			best = { state, units }
		}
	}
	return best
}

/** Your limits, lowest first: groggy, then hungover and awful when they take more. Nights with nothing logged don't count. */
export function limitsFrom(history: Night[]): Limit[] {
	const nights = history.filter((n) => n.units > 0)
	const limits: Limit[] = []
	for (let state = GROGGY; state <= AWFUL; state++) {
		const l = limitFor(nights, state)
		if (!l) continue
		// The same amount for two moods: the worse one is what it leads to.
		while (limits.length && limits[limits.length - 1].units >= l.units) limits.pop()
		limits.push(l)
	}
	return limits
}
