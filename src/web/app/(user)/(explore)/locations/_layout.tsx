import { Stack } from "../../../../router";

export default function LocationsLayout() {
  return (
    <Stack screenOptions={{ title: "", headerStyle: { backgroundColor: "var(--bg)" }, headerShadowVisible: false }}>
      <Stack.Screen name="edit-hours" options={{ title: "Opening hours", headerTitleAlign: "center" }} />
      <Stack.Screen name="edit-happy-hours" options={{ title: "Happy hours", headerTitleAlign: "center" }} />
    </Stack>
  );
}
