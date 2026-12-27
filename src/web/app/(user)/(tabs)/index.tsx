import { Wordmark } from "../../../ui/Logo";
import { useState } from "react";
import type { ReactElement } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useUserVisitCurrent, useUserVisitListByPeriod } from "@/api/visits";
import { useWellbeing } from "@/api/wellbeing";
import { format, startOfDay, subDays } from "date-fns";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useMe } from "@/api/me";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen } from "../../../router";
import BeerAmount from "../../../ui/drink/BeerAmount";
import { CountUp } from "../../../ui/motion";
import { usePendingDrinks } from "../../../ui/pendingDrinks";
import Icon from "../../../ui/Icon";
import Weather from "../../../ui/Weather";
import { useUnreadCount } from "@/api/notifications";
import { useNearbyLocations } from "@/api/locations/nearby_locations";
import Button from "../../../ui/Button";
import { Loading, ErrorNotice } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { haptic } from "../../../ui/haptics";
import { currentLang, t, ml as fmtMl } from "../../../ui/i18n";
import { useLogDrink } from "../../../ui/useLogDrink";

function greeting(getString: (k: string) => string) {
  const h = new Date().getHours();
  if (h >= 6 && h < 12) return getString("home.greeting.morning");
  if (h >= 18 && h <= 22) return getString("home.greeting.evening");
  return getString("home.greeting.hello");
}

/** Today: what you've had at this bar, and the next thing to do. */
export default function Today() {
  const { userId } = useAuth();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const { data: visit, isPending, isError, error, refetch } = useUserVisitCurrent(userId);
  const { data: today } = useUserVisitStatsByPeriod(userId, new Date(), "day");
  const { data: nearby } = useNearbyLocations(2);

  const header = <Screen options={{ title: getString("app_name"), headerTitle: () => <h1><Wordmark height={26} /></h1>, headerTitleAlign: "center", headerLeft: () => <Weather />, headerRight: () => <Bell /> }} />;
  if (isPending) return <>{header}<Loading /></>;
  if (isError) return <>{header}<div className="page"><ErrorNotice error={error} retry={refetch} /></div></>;

  const drinks: any[] = visit?.drinks ?? [];
  const attendees: any[] = visit?.attendees ?? [];
  const ml = visit?.totalMl ?? 0;
  const severalBars = (today?.totalLocations ?? 0) > 1;

  const select = (key: string, value: unknown) => queryClient.setQueryData(["selected", key], value);
  const logDrink = () => {
    const last = drinks.at(-1);
    select("drink", last ? { id: last.drink_id, name: last.name } : null);
    select("location", visit!.location);
    router.push("/add-drink");
  };
  const addPeople = () => {
    select("users", attendees);
    select("location", visit!.location);
    router.push({ pathname: "/add-users", params: { direct: "true" } });
  };
  const moveOn = (place?: any) => {
    if (visit) select("location", visit.location);
    else {
      select("location", place ?? null);
      select("users", []);
      select("drinks", []);
    }
    router.push("/add-location");
  };
  // Not out yet: the nearest bar, as a one-tap start (the check-in screen opens with it picked).
  const nearest: any = !visit ? ((nearby as any[] | undefined) ?? [])[0] : null;
  const q = currentLang() === "fr" ? "\u202f?" : "?";

  return (
    <>
      {header}
      <div className={`page today ${visit ? "" : "page--center"}`}>
        {!visit ? <MorningAfter /> : null}
        <section className="today-summary" aria-labelledby="today-title">
          {!visit && me?.f_name ? <p className="today-hello">{greeting(getString)}, {me.f_name}!</p> : null}
          <div className="center">
            <p id="today-title">{getString(visit ? "home.latest_visit.amount_drunk_at" : "home.latest_visit.amount_drunk")}</p>
            {visit ? (
              <Link href={`/locations/${visit.location.id}`} className="today-place">{visit.location.name}</Link>
            ) : (
              <p className="today-place">{getString("home.latest_visit.nothing")}</p>
            )}
          </div>
          <BeerAmount ml={ml} size={80} />
          {ml > 0 ? (
            <dl className="today-units">
              <div><dt>{getString("home.latest_visit.total_units")}</dt><dd><CountUp value={visit?.totalUnits ?? 0} pop /></dd></div>
              {severalBars ? <div><dt>{getString("home.latest_visit.total_units_today")}</dt><dd><CountUp value={today?.totalUnits ?? 0} pop /></dd></div> : null}
            </dl>
          ) : (
            <p className="center">{getString(visit ? "home.latest_visit.nothing_yet" : "home.start_a_session")}</p>
          )}
          <PendingNote />
        </section>

        <div className="today-actions">
          {visit ? (
            <>
              <div className="today-drink-row">
                <ActionCard
                  icon={<Icon name="beer-glass-full" size={24} />}
                  title={getString(drinks.length ? "home.action_buttons.drinks.title" : "home.action_buttons.no_drinks.title")}
                  sub={getString(drinks.length ? "home.action_buttons.drinks.subtitle" : "home.action_buttons.no_drinks.subtitle")}
                  onClick={logDrink}
                />
                {drinks.length ? <SameAgain visit={visit} /> : null}
              </div>
              <ActionCard
                icon={<Icon name={attendees.length === 0 ? "user" : attendees.length === 1 ? "user-group" : "users"} size={22} />}
                title={
                  attendees.length === 0
                    ? getString("home.action_buttons.no_users.title")
                    : attendees.length === 1
                      ? getString("home.action_buttons.users.title")
                      : (getString as any)("home.action_buttons.users.title_plural", { count: attendees.length })
                }
                sub={getString(attendees.length ? "home.action_buttons.users.subtitle" : "home.action_buttons.no_users.subtitle")}
                onClick={addPeople}
              />
            </>
          ) : null}
          {visit ? (
            <ActionCard
              icon={<Icon name="location-dot" size={24} />}
              title={getString("home.action_buttons.location.title")}
              sub={getString("home.action_buttons.location.subtitle")}
              onClick={() => moveOn()}
            />
          ) : (
            <>
              {/* The app's main action: the strongest thing on the first screen. */}
              {nearest ? (
                <button type="button" className="suggest" onClick={() => { haptic(); moveOn(nearest); }}>
                  <i className="fa-solid fa-location-crosshairs" aria-hidden="true" />
                  <span>{getString("home.actions.location.geo_button")} <b>{nearest.name}</b>{q}</span>
                  <b className="suggest-yes">{getString("home.actions.location.geo_button_yes")}</b>
                </button>
              ) : null}
              <Button block className="today-checkin" onClick={() => { haptic(); moveOn(); }}>
                <Icon name="location-dot" size={18} /> {t("Check in")}
              </Button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

/** The card plays its press-and-spring on release, then opens the next page. */
function ActionCard({ icon, title, sub, onClick }: { icon: ReactElement; title: string; sub: string; onClick: () => void }) {
  const [tapped, setTapped] = useState(false);
  const go = () => {
    if (tapped) return;
    haptic();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return onClick();
    setTapped(true);
    // Go just as the 180ms press-and-pop ends, so you see it without waiting on it.
    setTimeout(() => { setTapped(false); onClick(); }, 170);
  };
  return (
    <button type="button" className="action" onClick={go} data-tapped={tapped || undefined}>
      <span className="action-ring">{icon}</span>
      <span className="action-text">
        <span className="action-title">{title}</span>
        <span className="action-sub">{sub}</span>
      </span>
      <i className="fa-solid fa-plus action-plus" aria-hidden="true" />
    </button>
  );
}

/** Log the last drink again in one tap. It names what it repeats; the toast can undo it. */
/** Drinks logged without signal, still waiting to be sent. */
function PendingNote() {
  const pending = usePendingDrinks();
  if (!pending.length) return null;
  return <p className="pending-note" role="status"><i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" /> {t("%{n} waiting to send", { n: pending.length })}</p>;
}

/** In the morning, after a night out: one tap to say how it went. */
function MorningAfter() {
  const { userId } = useAuth();
  const hour = new Date().getHours();
  const yesterday = subDays(startOfDay(new Date()), 1);
  const { data } = useUserVisitListByPeriod(userId, yesterday, "day");
  const { data: mood } = useWellbeing(format(yesterday, "dd/MM/yyyy"));
  const morning = hour >= 6 && hour < 15;
  if (!morning || !(data as any)?.visits?.length || mood) return null;
  return (
    <Link href={`/history?day=${format(yesterday, "yyyy-MM-dd")}`} className="morning-card">
      <span className="morning-emoji" aria-hidden="true">🥴</span>
      <span><b>{t("How are you feeling after last night?")}</b><br /><span className="small muted">{t("Tell your Calendar, it takes a second.")}</span></span>
      <Icon name="angle-right" className="muted" />
    </Link>
  );
}

function SameAgain({ visit }: { visit: any }) {
  const { getString } = useStrings();
  const { log, isPending } = useLogDrink();
  const last = [...(visit.drinks ?? [])].sort((a: any, b: any) => (a.timestamp > b.timestamp ? 1 : -1)).at(-1);
  const again = () => {
    if (!last || isPending) return;
    haptic("thud"); // on the tap itself, so iPhones (which need a user gesture) feel it too
    log(visit, { id: last.drink_id, name: last.name }, last.ml, { label: t("Another one logged") });
  };
  const what = last ? `${last.name ?? ""} · ${fmtMl(last.ml)}` : "";
  return (
    <button type="button" className="action action--accent same-again" onClick={again} disabled={isPending} aria-label={`${getString("home.latest_visit.same_again")}: ${what}`}>
      {isPending ? <span className="spinner spinner--sm" aria-hidden="true" /> : <i className="fa-solid fa-repeat" aria-hidden="true" />}
      <span className="same-again-text">
        <span>{getString("home.latest_visit.same_again")}</span>
        {last ? <span className="same-again-what" aria-hidden="true">{what}</span> : null}
      </span>
    </button>
  );
}

/** The bell, top right on Today: a red dot while something's unread. */
function Bell() {
  const unread = useUnreadCount();
  return (
    <Link href="/notifications" className="icon-btn bell phone-only" aria-label={unread ? t("Notifications, %{n} unread", { n: unread }) : t("Notifications")}>
      <Icon name="bell" regular={!unread} />
      {unread ? <span className="bell-dot" aria-hidden="true" /> : null}
    </Link>
  );
}
