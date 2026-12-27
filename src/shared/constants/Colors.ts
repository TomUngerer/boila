// Helper function to convert a hex color to RGB
function hexToRgb(hex: string) {
	const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
	return result
		? {
				r: parseInt(result[1], 16),
				g: parseInt(result[2], 16),
				b: parseInt(result[3], 16),
		  }
		: null
}

// Function to get an RGBA string from a hex color and an opacity value
export function getColorWithOpacity(hexColor: string, opacity: number) {
	const { r, g, b } = hexToRgb(hexColor) || {}
	return `rgba(${r || 0}, ${g || 0}, ${b || 0}, ${opacity})`
}

const tintColor = "#f5ac56"

export default {
	light: {
		text: "#222222",
		background: "#ecf0f1",
		tint: tintColor,
		tabIconDefault: "#ccc",
		tabIconSelected: tintColor,
		white: "#ffffff",
		lgray: "#E8E9EB",
		gray: "#808080",
		red: "#eb4664",
		green: "#5db55d",
	},
	dark: {
		text: "#222222",
		background: "#ecf0f1",
		tint: tintColor,
		tabIconDefault: "#ccc",
		tabIconSelected: tintColor,
		white: "#ffffff",
		lgray: "#E8E9EB",
		gray: "#808080",
		red: "#eb4664",
		green: "#5db55d",
	},
	// dark: {
	// 	background: "#121212",        // A very dark background for dark mode (common in dark themes).
	// 	text: "#e0e0e0",             // Light text to contrast against the dark background.
	// 	tint: tintColor,
	// 	tabIconDefault: "#ccc",
	// 	tabIconSelected: tintColor,
	// 	white: "#000000",            // Switch white to black for dark mode.
	// 	lgray: "#303030",            // Lighter gray for subtle elements against the dark background.
	// 	gray: "#A0A0A0",             // Slightly lighter gray for text or borders.
	// 	red: "#ff6b81",              // A brighter red to pop against a dark background.
	// 	green: "#6fcf97", 
	// },

	// dark: {
	// 	text: "#d9d9de",
	// 	background: "#333",
	// 	tint: tintColorDark,
	// 	tabIconDefault: "#ccc",
	// 	tabIconSelected: tintColorDark,
	// },

	white: "#ffffff",
	background: "#ecf0f1",
	text: "#222222",
	tint: "#f5ac56",
	lgray: "#E8E9EB",
	gray: "#808080",
	red: "#eb4664",
	green: "#5db55d",

// 	white: "#000000",            // Switch white to black for dark mode.
// background: "#121212",        // A very dark background for dark mode (common in dark themes).
// text: "#e0e0e0",             // Light text to contrast against the dark background.
// tint: "#f5ac56",             // Tint can remain the same if it works well in both themes (optional).
// lgray: "#303030",            // Lighter gray for subtle elements against the dark background.
// gray: "#A0A0A0",             // Slightly lighter gray for text or borders.
// red: "#ff6b81",              // A brighter red to pop against a dark background.
// green: "#6fcf97",            // A brighter green for better visibility in dark mode.
}
