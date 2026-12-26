export function formatBigNumbers(number: number) {
	// Handle non-numeric input or negative numbers
	if (isNaN(number) || number < 0) {
		return {
			base: number,
			suffix: null,
		}
	}

	// Handle numbers less than 1000
	if (number < 1000) {
		return {
			base: number,
			suffix: null,
		}
	}

	const suffixes = ["", "K", "M", "B", "T"] // Suffixes for thousands, millions, billions, etc.

	const exponent = Math.floor(Math.log(Math.abs(number)) / Math.log(1000)) // Calculate the exponent (e.g., 3 for millions)
	const base = Math.floor(number / Math.pow(1000, exponent)) // Calculate the base number (e.g., 12.3 for 12.3 million)
	const suffix = suffixes[exponent] // Get the corresponding suffix

	return {
		base,
		suffix,
	}
}
