import useStrings from "@/constants/strings"
import { Stack } from "../../../../router"

export default function VisitDrinksLayout() {
	const { getString } = useStrings()
	return (
		<Stack
			screenOptions={{
				headerTitleAlign: "center",
				headerStyle: { backgroundColor: "var(--bg)" },
				headerShadowVisible: false,
				title: getString("edit_drink.title"),
			}}
		/>
	)
}
