import { startOfDay, subDays } from "date-fns"

/** A day runs from 8 in the morning to 8 the next (when check-ins end too), so a night out isn't cut in two at midnight. */
export const DAY_STARTS = 8

/** The day a moment belongs to (its midnight, for the calendar): 1 a.m. on the 28th is still the 27th. */
export const dayOf = (at: Date | string | number) => {
	const d = new Date(at)
	return startOfDay(d.getHours() < DAY_STARTS ? subDays(d, 1) : d)
}

/** The day we're in: still yesterday until 8 in the morning. */
export const thisDay = () => dayOf(new Date())
