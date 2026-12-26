export function normalizeString(str: string) {
	if (!str) return ""
	return str
		.toLowerCase() // Convert to lowercase
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "") // Remove accents
		.replace(/\s+/g, "") // Remove spaces
		.replace(/[']/g, "") // Remove apostrophes
}
