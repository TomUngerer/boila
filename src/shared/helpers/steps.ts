type Night = { state: number; units: number }

const MOODS = 5
/** The mornings after a drink it takes to know you; one odd night isn't enough. */
const ENOUGH = 5
/** More than this in a night (about 13 pints) is a mistyped drink. */
const MOST = 30

/**
 * Up to how many units each mood lasts, great to awful: what those mornings came after on average, as Me's "How you felt
 * the next day" shows. A mood you've never had falls between its neighbours. Null until there are enough mornings, a
 * rough one among them.
 */
export function stepsFrom(history: Night[]): number[] | null {
	const nights = history.filter((n) => n.units > 0 && n.units <= MOST)
	if (nights.length < ENOUGH || !nights.some((n) => n.state >= 3)) return null
	// A worse mood after less: the two are averaged together, so the steps only ever go up.
	const groups: { from: number; to: number; sum: number; n: number }[] = []
	for (let state = 1; state <= MOODS; state++) {
		const of = nights.filter((n) => n.state === state)
		if (!of.length) continue
		let g = { from: state, to: state, sum: of.reduce((a, n) => a + n.units, 0), n: of.length }
		for (let last = groups.at(-1); last && last.sum / last.n >= g.sum / g.n; last = groups.at(-1)) {
			groups.pop()
			g = { from: last.from, to: g.to, sum: last.sum + g.sum, n: last.n + g.n }
		}
		groups.push(g)
	}
	// Each group's average sits at its middle mood; the rest follow the line between them, from nothing at 0.
	const known = [{ at: 0, units: 0 }, ...groups.map((g) => ({ at: (g.from + g.to) / 2, units: g.sum / g.n }))]
	return Array.from({ length: MOODS }, (_, i) => {
		const at = i + 1
		const after = known.findIndex((k) => k.at >= at)
		// Past the worst you've had: on at the same pace as the way there.
		const [a, b] = after < 0 ? [known[0], known[known.length - 1]] : [known[after - 1], known[after]]
		return Math.round((a.units + ((b.units - a.units) * (at - a.at)) / (b.at - a.at)) * 10) / 10
	})
}
