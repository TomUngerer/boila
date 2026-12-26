import { useState, useMemo } from "react"
import { useNearbyLocations } from "../locations/nearby_locations"
import { type Location, useLocationList } from "../locations"
import { normalizeString } from "@/helpers/normalizeString"
import { useLocalSearchParams } from "../../../web/router"
import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data"

// Define the structure of nearby location data
interface NearbyLocation {
	distance: number
	lat: number
	lng: number
	location: Location
}

type LocationSearchResult = {
	query: string
	setQuery: (query: string) => void
	searchResults: Location[]
	nearby: Location[]
	suggestions: Location[]
	isLoading: boolean
	error?: Error
}

const useLocationSearch = (maxLocations = 10): LocationSearchResult => {
	const { includeHome, neq } = useLocalSearchParams<{
		includeHome?: string
		neq?: string
	}>()
	const [query, setQuery] = useState("")

	const {
		data: locationsData = [],
		isError: locationsIsError,
		error: locationsError,
		isPending: locationsIsPending,
	} = useLocationList()

	const {
		data: nearbyLocationsData = [],
		error: nearbyLocationsError,
		isLoading: nearbyLocationsIsPending,
	} = useNearbyLocations(maxLocations)

	const isLoading = locationsIsPending || nearbyLocationsIsPending
	const error = locationsIsError
		? locationsError
		: nearbyLocationsError?.message
		? nearbyLocationsError
		: undefined

	const [nearby, suggestions, searchResults] = useMemo(() => {
		if (isLoading || error) return [[], [], []]

		// Parse excluded location IDs
		const excludeIds = new Set(
			neq
				?.split(",")
				.map((id) => parseInt(id, 10))
				.filter((id) => !isNaN(id)) ?? []
		)

		const filterExcludedIds = (location: Location) =>
			!excludeIds.has(location.id)

		// Create Set for O(1) lookup of nearby location IDs
		const nearbyLocationIds = new Set(
			(nearbyLocationsData as NearbyLocation[])
				?.map((nearbyLoc) => nearbyLoc?.location?.id)
				.filter(Boolean)
		)

		// Filter nearby locations
		const nearby = (nearbyLocationsData as NearbyLocation[])
			?.map((nearbyLoc) => nearbyLoc.location)
			.filter((location) => nearbyLocationIds?.has(location?.id))
			.filter(filterExcludedIds)
			.slice(0, maxLocations)

		// Filter non-nearby locations
		const nonNearby = locationsData
			.filter(
				(location) =>
					![LOCATION_HOME_ID, LOCATION_AWAY_ID].includes(location.id)
			)
			.filter((location) => !nearbyLocationIds.has(location.id))
			.filter(filterExcludedIds)
			.slice(0, maxLocations - 1)

		// Find special locations if not excluded
		const home = !excludeIds.has(LOCATION_HOME_ID)
			? locationsData.find((location) => location.id === LOCATION_HOME_ID)
			: null

		const away = !excludeIds.has(LOCATION_AWAY_ID)
			? locationsData.find((location) => location.id === LOCATION_AWAY_ID)
			: null

		const suggestions = nonNearby

		// Search functionality
		const normalizedQuery = normalizeString(query)
		const searchResults = normalizedQuery
			? locationsData
					.filter(
						(location) =>
							![LOCATION_HOME_ID, LOCATION_AWAY_ID].includes(location.id)
					)
					.filter((location) => {
						const matchName = normalizeString(location.name).includes(
							normalizedQuery
						)
						const matchAddress = normalizeString(
							location.address || ""
						).includes(normalizedQuery)
						const matchType = normalizeString(
							location.type?.name || ""
						).includes(normalizedQuery)
						return matchName || matchAddress || matchType
					})
					.filter(filterExcludedIds)
					.slice(0, maxLocations)
			: []

		return [nearby, suggestions, searchResults]
	}, [
		locationsData,
		nearbyLocationsData,
		isLoading,
		error,
		query,
		includeHome,
		neq,
		maxLocations,
	])

	return {
		query,
		setQuery,
		searchResults,
		nearby,
		suggestions,
		isLoading,
		error,
	}
}

export default useLocationSearch
