export function calculateExpireTime(currentDate: Date) {
	// Get the local time zone offset in milliseconds
	const timezoneOffset = currentDate.getTimezoneOffset() * 60000

	// Create a new date set to 8 AM local time
	let expireTime = new Date(currentDate.getTime() - timezoneOffset) // Adjust for the local timezone
	expireTime.setUTCHours(8, 0, 0, 0) // Set time to 8 AM UTC equivalent

	// If it's already past 8 AM local time, set it to 8 AM tomorrow
	if (currentDate.getHours() >= 8) {
		expireTime.setUTCDate(expireTime.getUTCDate() + 1)
	}

	return expireTime.toISOString() // Return in UTC ISO format
}

export const getLastEightAM = (date = new Date()) => {
	const eightAM = new Date(date)
	eightAM.setHours(8, 0, 0, 0)
	if (date < eightAM) {
		eightAM.setDate(eightAM.getDate() - 1)
	}
	return eightAM
}

export const getNextEightAM = (date = new Date()) => {
	const eightAM = new Date(date)
	eightAM.setHours(8, 0, 0, 0)
	if (date > eightAM) {
		eightAM.setDate(eightAM.getDate() + 1)
	}
	return eightAM
}

// // Test function for calculateExpireTime
// export const testCalculateExpireTime = () => {
// 	const testCases = [
// 		{
// 			input: new Date("2022-02-01T07:00:00"),
// 			expected: "2022-02-01T08:00:00.000Z",
// 		},
// 		{
// 			input: new Date("2022-02-01T09:00:00"),
// 			expected: "2022-02-02T08:00:00.000Z",
// 		},
// 	]

// 	testCases.forEach(({ input, expected }, index) => {
// 		const result = calculateExpireTime(input)
// 		console.log(
// 			`Test ${index + 1} - calculateExpireTime(${input}): ${
// 				result === expected ? "PASSED" : "FAILED"
// 			} (Got: ${result}, Expected: ${expected})`
// 		)
// 	})
// }

// // Test function for getLastEightAM
// export const testGetLastEightAM = () => {
// 	const testCases = [
// 		{
// 			input: new Date("2022-02-01T07:00:00"),
// 			expected: new Date("2022-01-31T08:00:00"),
// 		},
// 		{
// 			input: new Date("2022-02-01T09:00:00"),
// 			expected: new Date("2022-02-01T08:00:00"),
// 		},
// 	]

// 	testCases.forEach(({ input, expected }, index) => {
// 		const result = getLastEightAM(input)
// 		console.log(
// 			`Test ${index + 1} - getLastEightAM(${input}): ${
// 				result.getTime() === expected.getTime() ? "PASSED" : "FAILED"
// 			} (Got: ${result}, Expected: ${expected})`
// 		)
// 	})
// }

// // Test function for getNextEightAM
// export const testGetNextEightAM = () => {
// 	const testCases = [
// 		{
// 			input: new Date("2022-02-01T07:00:00"),
// 			expected: new Date("2022-02-01T08:00:00"),
// 		},
// 		{
// 			input: new Date("2022-02-01T09:00:00"),
// 			expected: new Date("2022-02-02T08:00:00"),
// 		},
// 	]

// 	testCases.forEach(({ input, expected }, index) => {
// 		const result = getNextEightAM(input)
// 		console.log(
// 			`Test ${index + 1} - getNextEightAM(${input}): ${
// 				result.getTime() === expected.getTime() ? "PASSED" : "FAILED"
// 			} (Got: ${result}, Expected: ${expected})`
// 		)
// 	})
// }

// Run all tests
// testCalculateExpireTime()
// testGetLastEightAM()
// testGetNextEightAM()
