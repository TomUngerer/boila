import { type CurrentCityValues, type LanguageValues } from "@/constants/Data";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type Country } from "./countries";

export const useSelectedCountryQuery = () => {
	return useQuery<Country | null>({
		queryKey: ["selected", "country"],
		queryFn: () => null, // Initially, no country is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSetSelectedCountry = () => {
	const queryClient = useQueryClient();
	return (country: Country | null) => {
		queryClient.setQueryData(["selected", "country"], country);
	};
};

export const useSelectedLocationQuery = () => {
	return useQuery<{ id: number; name: string } | null>({
		queryKey: ["selected", "location"],
		queryFn: () => null, // Initially, no location is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSetSelectedLocation = () => {
	const queryClient = useQueryClient();
	return (location: { id: number; name: string } | null) => {
		queryClient.setQueryData(["selected", "location"], location);
	};
};

export const useSelectedLocationTypeQuery = () => {
	return useQuery<{ id: number; name: string } | null>({
		queryKey: ["selected", "location_type"],
		queryFn: () => null, // Initially, no location type is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSetSelectedLocationType = () => {
	const queryClient = useQueryClient();
	return (locationType: { id: number; name: string } | null) => {
		queryClient.setQueryData(["selected", "location_type"], locationType);
	};
};

export const useSelectedUsersQuery = () => {
	return useQuery({
		queryKey: ["selected", "users"],
		queryFn: () => [], // Initially, no users are selected
		enabled: false, // This query won't run automatically
	});
};

export const useSelectedLanguageQuery = () => {
	return useQuery<LanguageValues>({
		queryKey: ["selected", "language"],
		queryFn: () => "en", // Initially, English is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSetSelectedLanguage = () => {
	const queryClient = useQueryClient();
	return (language: LanguageValues) => {
		queryClient.setQueryData(["selected", "language"], language);
	};
};

export const useSelectedCurrentCityQuery = () => {
	return useQuery<CurrentCityValues>({
		queryKey: ["selected", "current_city"],
		queryFn: () => "mrs", // Initially, Marseille is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSetSelectedCurrentCity = () => {
	const queryClient = useQueryClient();
	return (currentCity: CurrentCityValues) => {
		queryClient.setQueryData(["selected", "current_city"], currentCity);
	};
};

export const useSelectedFriendGroupQuery = () => {
	return useQuery({
		queryKey: ["selected", "friend_group"],
		queryFn: () => null, // Initially, no drink sub type is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSelectedDrinkQuery = () => {
	return useQuery<any | null>({
		queryKey: ["selected", "drink"],
		queryFn: () => null, // Initially, no drink is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSelectedDrinkTypeQuery = () => {
	return useQuery({
		queryKey: ["selected", "drink_type"],
		queryFn: () => null, // Initially, no drink type is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSelectedDrinkSubTypeQuery = () => {
	return useQuery({
		queryKey: ["selected", "drink_sub_type"],
		queryFn: () => null, // Initially, no drink sub type is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSelectedDateQuery = () => {
	return useQuery({
		queryKey: ["selected", "date"],
		queryFn: () => null, // Initially, no date is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSelectedVisitDrinksQuery = () => {
	return useQuery({
		queryKey: ["selected", "visit_drinks"],
		queryFn: () => [], // Initially, no visit drinks are selected
		enabled: false, // This query won't run automatically
	});
};

type OpeningHours = { open_time: string; close_time: string; days: number[] };

export const useSelectedOpeningHoursQuery = () => {
	return useQuery({
		queryKey: ["selected", "opening", "hours"],
		queryFn: () => [], // Initially, no date is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSetSelectedOpeningHoursQuery = () => {
	const queryClient = useQueryClient();
	return (openingHours: OpeningHours[] | []) => {
		queryClient.setQueryData(["selected", "opening", "hours"], openingHours);
	};
};

export const useSelectedHappyHoursQuery = () => {
	return useQuery({
		queryKey: ["selected", "happy", "hours"],
		queryFn: () => [], // Initially, no date is selected
		enabled: false, // This query won't run automatically
	});
};

export const useSetSelectedHappyHoursQuery = () => {
	const queryClient = useQueryClient();
	return (happyHours: OpeningHours[] | []) => {
		queryClient.setQueryData(["selected", "happy", "hours"], happyHours);
	};
};
