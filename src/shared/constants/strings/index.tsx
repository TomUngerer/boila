// useStrings.js
import { useState, useEffect, useMemo } from "react"
import { useAuth } from "@/providers/AuthProvider"
import strings_en from "./strings_en"
import strings_fr from "./strings_fr"
import marseillais from "./marseillais.json"
import { useMe } from "@/api/me"
import { type LanguageValues } from "../Data"
import { useSelectedLanguageQuery } from "@/api/selected"

const interpolateString = (str: string, params: any) => {
	if (typeof str !== "string") return str
	return str.replace(/%{(\w+)}/g, (_, key) =>
		params[key] !== undefined ? params[key] : `%{${key}}`
	)
}

/** Marseillais, by the same keys as getString and t(). What isn't here stays in French. */
const MARSEILLAIS: Record<string, string> = marseillais

const createStringGetter = (strings: any) => {
	return (key: string, params = {}) => {
		const keys = key.split(".")
		let value = strings
		for (const k of keys) {
			value = value?.[k]
			if (value === undefined) return key // Return the key if not found
		}
		return interpolateString(value, params)
	}
}

const useStrings = () => {
	const { userId } = useAuth()
	const { data: selectedLanguage } = useSelectedLanguageQuery()

	const { data: userData, error: userError, isLoading: userLoading } = useMe()
	// French until someone picks English. Known on the first frame when this phone has it saved, so a French screen doesn't start in English.
	const [language, setLanguage] = useState<LanguageValues>(() => ((userId && userData ? userData.language || "en" : selectedLanguage) === "en" ? "en" : "fr"))
	const [currentStrings, setCurrentStrings] = useState<any>(() => (language === "fr" ? strings_fr : strings_en))

	useEffect(() => {
		if (!userId) {
			setCurrentStrings(selectedLanguage === "en" ? strings_en : strings_fr)
			setLanguage(selectedLanguage || "fr")
		} else if (userData && !userLoading && !userError) {
			switch (userData.language) {
				case "mrs": // French, with MARSEILLAIS over it
				case "fr":
					setCurrentStrings(strings_fr)
					setLanguage("fr")
					break
				case "en":
				default:
					setCurrentStrings(strings_en)
					setLanguage("en")
			}
		}
	}, [userId, userData, userLoading, userError, selectedLanguage])

	const isMarseillais = !!userId && userData?.language === "mrs"
	const getString = useMemo(() => {
		const say = createStringGetter(currentStrings)
		return isMarseillais ? (key: string, params = {}) => (MARSEILLAIS[key] ? interpolateString(MARSEILLAIS[key], params) : say(key, params)) : say
	}, [currentStrings, isMarseillais])

	const getDbString = (obj: any, key: string) => {
		if (language === "fr" && obj[`${key}_fr`]) {
			return obj[`${key}_fr`]
		}
		return obj[key]
	}

	return {
		getString,
		getDbString,
		language,
		isMarseillais,
	}
}

export default useStrings
