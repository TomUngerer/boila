import { Link, Tabs } from "../../../router";
import { IconButton } from "../../../ui/Button";
import Icon from "../../../ui/Icon";
import { t } from "../../../ui/i18n";

/** The tab screens' headers. (The menu itself is drawn by the signed-in shell.) */
export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerTitleAlign: "center" }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="explore" options={{ headerShown: false, title: "Explore" }} />
      <Tabs.Screen name="history" options={{ headerShown: false, title: "Calendar" }} />
      <Tabs.Screen
        name="crawls"
        options={{
          title: t("Crawls"),
          headerLeft: () => <IconButton href="/crawls/new" label={t("New pub crawl")} icon={<Icon name="plus" />} />,
          headerRight: () => <IconButton href="/explore" label={t("Search")} icon={<Icon name="magnifying-glass" />} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          // No bar or title (the username is on the page): Stats and Settings in the corners.
          headerBare: true,
          pageTitle: "Me",
          headerLeft: () => <Link href="/stats" className="head-pill"><Icon name="chart-simple" size={16} /><span>{t("Stats")}</span></Link>,
          headerRight: () => <IconButton href="/settings" label={t("Settings")} icon={<Icon name="gear" />} />,
        }}
      />
    </Tabs>
  );
}
