import { Stack } from "../../../router"

export default function GroupsLayout() {
	return (
		<Stack
			screenOptions={{
				headerTitleAlign: "center",
				headerStyle: { backgroundColor: "var(--bg)" },
				headerShadowVisible: false,
			}}>
			<Stack.Screen name="index" options={{ title: "Mate groups" }} />
			<Stack.Screen name="new" options={{ title: "New mate group" }} />
			<Stack.Screen name="[id]/edit" options={{ title: "Edit mate group" }} />
		</Stack>
	)
}
