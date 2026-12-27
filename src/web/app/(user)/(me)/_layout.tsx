import { Stack } from "../../../router"

export default function MeLayout() {
	return (
		<Stack
			screenOptions={{
				headerTitleAlign: "center",
				headerStyle: { backgroundColor: "var(--bg)" },
				headerShadowVisible: false,
			}}>
			<Stack.Screen name="stats" options={{ headerShown: false }} />
			<Stack.Screen name="settings" options={{ headerShown: false }} />
			<Stack.Screen name="invite" options={{ title: "Invite friends" }} />
			<Stack.Screen name="notifications" options={{ title: "Notifications" }} />
			<Stack.Screen
				name="update-password"
				options={{ title: "Change password" }}
			/>
		</Stack>
	)
}
