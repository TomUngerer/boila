import Filter from "bad-words"
// email, first name, instagram, last name, password, postcode, username, website

// EMAIL
export function isValidEmail(email: string, existingEmails: any[]) {
	// is empty
	if (email === "") {
		return { isValid: false, message: "Email is required" }
	}

	// is not valid
	const emailRegex = /^[a-zA-Z0-9.+-_]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
	if (!emailRegex.test(email)) {
		return { isValid: false, message: "Email is not valid" }
	}

	// is not available
	if (existingEmails && existingEmails.length > 0) {
		if (existingEmails.includes(email)) {
			return { isValid: false, message: "Email is already taken" }
		}
	}
	return { isValid: true, message: "" }
}

// FIRST NAME
export function isValidFirstName(name: string) {
	let filter = new Filter()
	filter.removeWords("hell", "sadist")

	// is empty
	if (name === "") {
		return { isValid: false, message: "First name is required" }
	}
	// is not valid
	if (!/^[a-zA-Z0-9- ]+$/.test(name)) {
		return { isValid: false, message: `First name isn't valid` }
	}

	// is profane
	if (filter.isProfane(name)) {
		return { isValid: false, message: `No profanities please` }
	}

	// is too short
	if (name.length < 2) {
		return { isValid: false, message: `First name is too short` }
	}
	return { isValid: true, message: "" }
}

// INSTAGRAM
export function isValidInstagram(instagram: string) {
	const instagramRegex = /^[a-zA-Z0-9._]{5,30}$/
	if (!instagramRegex.test(instagram)) {
		return {
			isValid: false,
			message: "Instagram handle doesn't seem right... 🙂‍↔️",
		}
	}
	return { isValid: true, message: "" }
}

// LAST NAME
export function isValidLastName(name: string) {
	let filter = new Filter()
	filter.removeWords("hell", "sadist")

	// is empty
	if (name === "") {
		return { isValid: false, message: "Last name is required" }
	}
	// is not valid
	if (!/^[a-zA-Z0-9- ]+$/.test(name)) {
		return { isValid: false, message: `Last name isn't valid` }
	}

	// is profane
	if (filter.isProfane(name)) {
		return { isValid: false, message: `No profanities please` }
	}

	// is too short
	if (name.length < 2) {
		return { isValid: false, message: `Last name is too short` }
	}
	return { isValid: true, message: "" }
}

// PASSWORD
export function isValidPassword(password: string) {
	// is empty
	if (password === "") {
		return { isValid: false, message: "Password is required" }
	}
	// is too short
	if (password.length < 6) {
		return {
			isValid: false,
			message: `Password must be at least 6 characters long`,
		}
	}
	// lowercase
	if (!/[a-z]/.test(password)) {
		return {
			isValid: false,
			message: `Password must contain lowercase letters`,
		}
	}
	// uppercase
	if (!/[A-Z]/.test(password)) {
		return {
			isValid: false,
			message: `Password must contain uppercase letters`,
		}
	}
	// numbers
	if (!/[0-9]/.test(password)) {
		return { isValid: false, message: `Password must contain numbers` }
	}
	// symbols
	if (!/[^a-zA-Z0-9]/.test(password)) {
		return { isValid: false, message: `Password must contain symbols` }
	}
	return { isValid: true, message: "" }
}

// POSTCODE
export function isValidPostcode(code: string) {
	const postalCodePattern = /^(F-)?((2[A|B])|[0-9]{2})[0-9]{3}$/
	return postalCodePattern.test(code.toUpperCase())
}

export function formatPostcode(p: string) {
	if (isValidPostcode(p)) {
		var postcodeRegEx = /(^[A-Z]{1,2}[0-9]{1,2})([0-9][A-Z]{2}$)/i
		return p.replace(postcodeRegEx, "$1 $2")
	} else {
		return p
	}
}

// USERNAME
export function isValidUsername(username: string, existingUsernames?: any[]) {
	let filter = new Filter()
	filter.removeWords("hell", "sadist")

	// is empty
	if (username === "") {
		return { isValid: false, message: "Username is required" }
	}
	// is too long
	if (username.length > 20) {
		return { isValid: false, message: "Username is too long" }
	}

	// is profane
	if (filter.isProfane(username)) {
		return { isValid: false, message: `No profanities please` }
	}
	// is not valid
	if (!/^[a-z0-9_.]+$/.test(username)) {
		return { isValid: false, message: "Lowercase letters, numbers, dots and underscores only" }
	}

	// is too short
	if (username.length < 3) {
		return { isValid: false, message: "Username is too short" }
	}

	// is not available
	if (existingUsernames && existingUsernames.length > 0) {
		if (existingUsernames.includes(username)) {
			return { isValid: false, message: "Username is already taken" }
		}
	}
	return { isValid: true, message: "" }
}

// WEBSITE
export function isValidWebsite(url: string) {
	const urlRegex = /^(http|https):\/\/[^\s]+[.][^\s]+$/
	if (!urlRegex.test(url)) {
		return {
			isValid: false,
			message: `Website isn't formatted correctly... 🤔`,
		}
	} else {
		return { isValid: true, message: "" }
	}
}
