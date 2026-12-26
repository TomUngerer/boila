import { Stack } from "../../../router";

/** The check-in steps: a plain header on the page colour, back arrow only. */
export default function DashboardLayout() {
  return <Stack screenOptions={{ title: "", headerShadowVisible: false, headerStyle: { backgroundColor: "var(--bg)" } }} />;
}
