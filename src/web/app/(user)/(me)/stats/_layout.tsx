import { Stack } from "../../../../router"

export default function StatsLayout() {
	return (
		<Stack
			screenOptions={{
				headerTitleAlign: "center",
				headerStyle: { backgroundColor: "var(--bg)" },
				headerShadowVisible: false,
			}}>
			<Stack.Screen name="index" options={{ title: "Your stats" }} />
			<Stack.Screen name="drinks" options={{ title: "Drinks you've had" }} />
			<Stack.Screen
				name="favourite-drinks"
				options={{ title: "Favourite drinks" }}
			/>
			<Stack.Screen
				name="disliked-drinks"
				options={{ title: "Disliked drinks" }}
			/>
			<Stack.Screen
				name="locations"
				options={{ title: "Places you've been" }}
			/>
			<Stack.Screen
				name="favourite-locations"
				options={{ title: "Favourite places" }}
			/>
			<Stack.Screen
				name="disliked-locations"
				options={{ title: "Disliked places" }}
			/>
		</Stack>
	)
}
