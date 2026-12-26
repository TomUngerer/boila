import { Redirect } from "../../../../router";

/** The APK's Explore pane, now a tab of /explore. */
export default function Go() {
  return <Redirect href="/explore?tab=locations" />;
}
