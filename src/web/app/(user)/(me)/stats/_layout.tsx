import { Stack } from "../../../../router"

export default function StatsLayout() {
	return (
		<Stack
			screenOptions={{
				headerTitleAlign: "center",
				headerStyle: { backgroundColor: "var(--bg)" },
				headerShadowVisible: false,
			}}>
			<Stack.Screen name="index" options={{ title: "Drinks and places" }} />
			<Stack.Screen name="drinks" options={{ title: "Drinks you've had" }} />
			<Stack.Screen
				name="favourite-drinks"
				options={{ title: "Favourite drinks" }}
			/>
			<Stack.Screen
				name="disliked-drinks"
				options={{ title: "Drinks you don't like" }}
			/>
			<Stack.Screen
				name="places"
				options={{ title: "Places you've been" }}
			/>
			<Stack.Screen
				name="favourite-places"
				options={{ title: "Favourite places" }}
			/>
			<Stack.Screen
				name="disliked-places"
				options={{ title: "Disliked places" }}
			/>
		</Stack>
	)
}
