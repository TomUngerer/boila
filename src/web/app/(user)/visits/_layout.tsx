import useStrings from "@/constants/strings"
import { Stack } from "../../../router"

export default function VisitsLayout() {
	const { getString } = useStrings()
	return (
		<Stack
			screenOptions={{
				headerTitleAlign: "center",
				headerStyle: { backgroundColor: "var(--bg)" },
				headerShadowVisible: false,
			}}>
			<Stack.Screen
				name="new"
				options={{ title: getString("add_visit.title") }}
			/>
			<Stack.Screen
				name="[id]/edit"
				options={{ title: getString("edit_visit.title") }}
			/>
			<Stack.Screen
				name="drink"
				options={{ title: getString("edit_drink.title") }}
			/>
		</Stack>
	)
}
