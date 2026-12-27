import type { ReactNode } from "react"
import useStrings from "@/constants/strings"
import { Stack } from "../../../router"
import { IconButton } from "../../../ui/Button"
import Icon from "../../../ui/Icon"
import { router } from "../../../router"
import { t } from "../../../ui/i18n"

/** Pickers: a titled header with a back arrow. */
export default function SearchLayout() {
	const { getString } = useStrings()
	return (
		<Stack
			screenOptions={{
				headerTitleAlign: "center",
				headerTitle: ({ children }: { children?: ReactNode }) => <h1 className="picker-title">{children}</h1>,
				headerStyle: { backgroundColor: "var(--bg)" },
				headerShadowVisible: false,
			}}>
			<Stack.Screen
				name="searchCountries"
				options={{ title: getString("search.countries.title") }}
			/>
			<Stack.Screen
				name="searchDrinks"
				options={{
					title: getString("search.drinks.title"),
					headerRight: () => (
						<IconButton
							label={t("New drink")}
							icon={<Icon name="plus" />}
							onClick={() => router.replace("/drinks/new")}
						/>
					),
				}}
			/>
			<Stack.Screen
				name="searchDrinkTypes"
				options={{ title: getString("search.drink_types.title") }}
			/>
			<Stack.Screen
				name="searchDrinkSubTypes"
				options={{ title: getString("search.drink_sub_types.title") }}
			/>
			<Stack.Screen
				name="searchLocations"
				options={{
					title: getString("search.locations.title"),
					headerRight: () => (
						<IconButton
							label={t("New location")}
							icon={<Icon name="plus" />}
							onClick={() => router.replace("/locations/new")}
						/>
					),
				}}
			/>
			<Stack.Screen
				name="searchLocationTypes"
				options={{ title: getString("search.location_types.title") }}
			/>
			<Stack.Screen
				name="searchUsers"
				options={{ title: getString("search.users.title") }}
			/>
			<Stack.Screen name="searchLanguages" options={{ title: "Languages" }} />
		</Stack>
	)
}
