import { api, q } from "@/lib/convex"
import { useQuery } from "@tanstack/react-query"
import {  useMemo } from "react"
import { orderByDistance, getDistance } from "geolib"
import { useLocation } from "."
import { useCoordinates } from "../geolocalisation/coords"
import useStrings from "@/constants/strings"


export const useNearbyLocations = (maxLocations = 10) => {
  const { coords: userCoordinates } = useCoordinates();
  const { language } = useStrings();
	
  const { data: geoLocations, isLoading, error: geoLocationsError } = useQuery({
    queryKey: ["geolocations", language],
    queryFn: () => q(api.places.locationList, { language, withCoordsOnly: true }) as Promise<any[]>,
  });

  const nearestLocations = useMemo(() => {
    if (!userCoordinates || !geoLocations) return [];

    const orderedLocations = orderByDistance(
      { latitude: userCoordinates.latitude, longitude: userCoordinates.longitude },
      geoLocations
    );

    return orderedLocations
      .slice(0, maxLocations)
      .map((location) => {
        const distance = getDistance(userCoordinates, {
          latitude: (location as any).latitude!,
          longitude: (location as any).longitude!,
        });
        return { ...location, distance };
      });
  }, [userCoordinates, geoLocations, maxLocations]);

  return { data: nearestLocations, isLoading, error: geoLocationsError };
};


export const useNearbyLocationsByLocation = (locationId: number, maxLocations = 10) => {
  const { language } = useStrings();
	
  const { data: locationData, isLoading: locationIsLoading, error: locationError } = useLocation(locationId);
  const { data: geoLocations, isLoading: geoLocationsLoading, error: geoLocationsError } = useQuery({
    queryKey: ["geolocations", language],
    queryFn: () => q(api.places.locationList, { language, withCoordsOnly: true }) as Promise<any[]>,
  });

  const nearestLocations = useMemo(() => {
    if (!locationData || !locationData.latitude || !locationData.longitude || !geoLocations) return [];

    const orderedLocations = orderByDistance(
      { latitude: locationData.latitude!, longitude: locationData.longitude! },
      geoLocations.filter((loc) => loc.id !== locationId)
    );

    return orderedLocations
      .slice(0, maxLocations)
      .map((location) => {
        const distance = getDistance(
          { latitude: locationData.latitude!, longitude: locationData.longitude! },
          { latitude: (location as any).latitude!, longitude: (location as any).longitude! }
        );
        return { ...location, distance };
      });
  }, [locationData, geoLocations, maxLocations]);

  return { data: nearestLocations, isLoading: locationIsLoading || geoLocationsLoading, error: locationError || geoLocationsError };
};