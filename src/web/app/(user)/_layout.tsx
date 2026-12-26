import { useAuth } from "@/providers/AuthProvider";
import { useMe } from "@/api/me";
import { Link, Redirect, Slot, useCleanPath } from "../../router";
import Avatar from "../../ui/Avatar";
import Icon from "../../ui/Icon";
import { t } from "../../ui/i18n";
import { FEATURES } from "../../ui/features";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { flush } from "../../ui/pendingDrinks";

/** Send drinks logged offline: on open, when the connection comes back, and every 30 s. */
function PendingSync() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const run = () => flush(() => {
      queryClient.invalidateQueries({ queryKey: ["user_visits"] });
      queryClient.invalidateQueries({ queryKey: ["user_visit_stats"] });
    });
    run();
    window.addEventListener("online", run);
    const timer = setInterval(run, 30_000);
    return () => { window.removeEventListener("online", run); clearInterval(timer); };
  }, [queryClient]);
  return null;
}

/** The tab screens. On phones the menu shows only on these, as in the APK. */
const TAB_PATHS = ["/", "/explore", "/history", "/me", ...(FEATURES.crawls ? ["/crawls"] : [])];

/**
 * The signed-in app: the menu (bottom bar on phones, rail or sidebar on
 * wider screens, where it stays on every screen) and the current screen.
 */
export default function UserLayout() {
  const { userId } = useAuth();
  const path = useCleanPath();
  if (!userId) return <Redirect href="/sign-in" />;
  // A switched-off feature's addresses lead back to Today.
  if (!FEATURES.crawls && (path === "/crawls" || path.startsWith("/crawls/"))) return <Redirect href="/" />;
  const onTab = TAB_PATHS.includes(path);
  return (
    <div className="shell">
      <PendingSync />
      <AppNav path={path} hiddenOnPhone={!onTab} userId={userId} />
      <main className={`shell-main ${onTab ? "has-bottombar" : ""}`} id="main">
        <Slot />
      </main>
    </div>
  );
}

function AppNav({ path, hiddenOnPhone, userId }: { path: string; hiddenOnPhone: boolean; userId: string }) {
  const { data: me } = useMe();
  const day = new Date().getDate();
  const is = (p: string) => (p === "/" ? path === "/" : path === p || path.startsWith(p + "/"));
  const items = [
    { href: "/", label: t("Today"), icon: <Icon name={is("/") ? "beer-glass-full" : "beer-glass"} size={20} /> },
    { href: "/explore", label: t("Explore"), icon: <Icon name="magnifying-glass" size={20} /> },
    { href: "/history", label: t("Calendar"), icon: <span className="nav-date"><span>{day}</span></span> },
  ];
  return (
    <nav className="nav" aria-label={t("Main")} data-hidden={hiddenOnPhone}>
      <Link href="/" className="nav-brand" aria-label={t("Boilà, Today")}>
        <Icon name="beer-glass-full" size={26} />
        <span className="nav-brand-name">Boilà</span>
      </Link>
      <ul className="nav-list">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} replace className="nav-item" aria-current={is(it.href) ? "page" : undefined}>
              <span className="nav-icon">{it.icon}</span>
              <span className="nav-label">{it.label}</span>
            </Link>
          </li>
        ))}
        {FEATURES.crawls ? <li className="nav-wide-only">
          <Link href="/crawls" replace className="nav-item" aria-current={is("/crawls") ? "page" : undefined}>
            <span className="nav-icon"><Icon name="person-walking" size={22} /></span>
            <span className="nav-label">{t("Crawls")}</span>
          </Link>
        </li> : null}
        <li>
          <Link href="/me" replace className="nav-item nav-item--me" aria-current={is("/me") ? "page" : undefined} aria-label={me?.username ? `${t("Me")}, @${me.username}` : t("Me")}>
            <span className="nav-icon"><Avatar userId={userId} size={44} /></span>
            <span className="nav-label">{t("Me")}</span>
          </Link>
        </li>
      </ul>
      <div className="nav-extra">
        <Link href="/notifications" className="nav-item" aria-current={is("/notifications") ? "page" : undefined}>
          <span className="nav-icon"><Icon name="bell" size={20} /></span>
          <span className="nav-label">{t("Notifications")}</span>
        </Link>
        {/* The sidebar only (like this whole group): on phones Stats is the button at the top of Me. */}
        <Link href="/stats" className="nav-item" aria-current={is("/stats") ? "page" : undefined}>
          <span className="nav-icon"><Icon name="chart-simple" size={20} /></span>
          <span className="nav-label">{t("Stats")}</span>
        </Link>
        <Link href="/settings" className="nav-item" aria-current={is("/settings") ? "page" : undefined}>
          <span className="nav-icon"><Icon name="gear" size={20} /></span>
          <span className="nav-label">{t("Settings")}</span>
        </Link>
      </div>
    </nav>
  );
}
