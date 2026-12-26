export function arraysEqual(arr1: any, arr2: any) {
	if (!arr1 || !arr2) return false
	if (arr1.length !== arr2.length) return false

	for (let i = 0; i < arr1.length; i++) {
		if (typeof arr1[i] === "object" && typeof arr2[i] === "object") {
			// Recursive comparison for nested objects/arrays
			return arraysEqual(arr1[i], arr2[i])
		} else if (arr1[i] !== arr2[i]) {
			return false
		}
	}
	return true
}
