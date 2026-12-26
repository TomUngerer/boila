type Coordinates = {
	latitude: number
	longitude: number
}

export function haversineDistance(coord1: Coordinates, coord2: Coordinates) {
	const R = 6371 // Radius of the Earth in kilometers
	const lat1 = (coord1.latitude * Math.PI) / 180 // Convert degrees to radians
	const lon1 = (coord1.longitude * Math.PI) / 180
	const lat2 = (coord2.latitude * Math.PI) / 180
	const lon2 = (coord2.longitude * Math.PI) / 180

	const dlat = lat2 - lat1
	const dlon = lon2 - lon1

	const a =
		Math.sin(dlat / 2) * Math.sin(dlat / 2) +
		Math.cos(lat1) * Math.cos(lat2) * Math.sin(dlon / 2) * Math.sin(dlon / 2)

	const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

	const distanceInKm = R * c // Distance in kilometers
	return distanceInKm
}

export function walkingTimeInMinutes(distanceInKm: number) {
	const walkingSpeedKmPerHour = 5 // Average walking speed in km/h
	const timeInHours = distanceInKm / walkingSpeedKmPerHour // Time in hours
	const timeInMinutes = timeInHours * 60 // Convert to minutes
	return timeInMinutes
}

// // Example usage:
// const coord1 = { latitude: 43.7102, longitude: 7.2620 }; // Nice, France
// const coord2 = { latitude: 48.8566, longitude: 2.3522 }; // Paris, France

// const distance = haversineDistance(coord1, coord2);
// const walkingMinutes = walkingTimeInMinutes(distance);

// console.log(`Distance: ${distance.toFixed(2)} km`);
// console.log(`Walking time: ${walkingMinutes.toFixed(0)} minutes`);
