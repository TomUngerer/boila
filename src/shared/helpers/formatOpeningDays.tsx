
interface DayLabel {
	id: number
	label: string
}

/**
 * [1, 2, 3, 4, 5] → "Weekdays"; days are 1 = Monday … 7 = Sunday. Pass the caller's
 * getString (from useStrings): this runs once per hours row, so it must not call a hook.
 */
const formatOpeningDays = (input: number[], getString: (key: string) => string) => {
	const days = [...input]
	const labels: DayLabel[] = [
		{ id: 1, label: getString("days.mon") },
		{ id: 2, label: getString("days.tue") },
		{ id: 3, label: getString("days.wed") },
		{ id: 4, label: getString("days.thu") },
		{ id: 5, label: getString("days.fri") },
		{ id: 6, label: getString("days.sat") },
		{ id: 7, label: getString("days.sun") },
	]
	// Sort days in ascending order
	days.sort((a, b) => a - b)

	// Handle the case when there's only one day
	if (days.length === 1) {
		return getLabel(days[0])
	}

	// Special cases
	if (days.length === 7) {
		return getString("location.every_day")
	}
	if (days.length === 5 && days.every((day, index) => day === index + 1)) {
		return getString("location.weekdays")
	}
	if (days.length === 2 && days.includes(6) && days.includes(7)) {
		return getString("location.weekends")
	}

	// Check if days wrap around the week
	const isWrapped = days[0] > days[days.length - 1]

	// Initialize variables for the output string and the start day
	let output = ""
	let startDay = days[0]

	// Iterate through the sorted days
	for (let i = 1; i < days.length; i++) {
		// If the difference between the current day and the previous day is not 1
		if (days[i] !== days[i - 1] + 1) {
			// Append the start and end days of the consecutive block to the output string
			output += createRange(startDay, days[i - 1])

			// If it's a wrapped case, append the first consecutive block
			if (isWrapped && i === days.length - 1) {
				output += ", "
				output += createRange(days[i], days[days.length - 1])
			} else {
				output += ", "
			}

			// Update the start day for the next consecutive block
			startDay = days[i]
		}
	}

	// Append the last consecutive block if not wrapped
	if (!isWrapped) {
		output += createRange(startDay, days[days.length - 1])
	}

	// Helper function to create a range string for consecutive days
	function createRange(start: number, end: number): string {
		const startLabel = getLabel(start)
		const endLabel = getLabel(end)
		return start === end ? startLabel : `${startLabel} - ${endLabel}`
	}

	// Helper function to get the day label based on the day ID
	function getLabel(dayId: number): string {
		return labels.find((label) => label.id === dayId)?.label || ""
	}

	return output
}

export default formatOpeningDays
