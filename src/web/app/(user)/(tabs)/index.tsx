import { thisDay } from "@/helpers/night";
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type HTMLAttributes, type Ref } from "react";
import { Wordmark } from "../../../ui/Logo";
import { useQueryClient } from "@tanstack/react-query";
import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";
import { useDaysOutBefore, useFriendsOut, useUserVisitCurrent, useUserVisitListByPeriod } from "@/api/visits";
import { useBuddies } from "@/api/friends";
import { useWellbeing } from "@/api/wellbeing";
import { format, startOfDay, subDays } from "date-fns";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useMe } from "@/api/me";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen } from "../../../router";
import PlaceLink from "../../../ui/PlaceLink";
import { notAPlace, placeName } from "../../../ui/placePage";
import { LANDED, nextGlass, rocking, sendOff, slideIn } from "../../../ui/clink";
import BigButton from "../../../ui/BigButton";
import { AnyGlass } from "../../../ui/drink/BeerAmount";
import { KINDS, savedGlass, saveGlass, type Kind } from "../../../ui/drink/glasses";
import { rollAway, useCircle } from "../../../ui/circle";
import { CountUp } from "../../../ui/motion";
import { usePendingDrinks } from "../../../ui/pendingDrinks";
import Icon from "../../../ui/Icon";
import FriendsOut, { NoMatesYet } from "../../../ui/FriendsOut";
import { AlertsOffer } from "../../../ui/PhoneAlerts";
import GetHome from "../../../ui/GetHome";
import { useOutings } from "@/api/outings";
import Outings, { AskedOut } from "../../../ui/Outings";
import LifeBar from "../../../ui/LifeBar";
import { useNight } from "../../../ui/useNight";
import BeerBackdrop from "../../../ui/BeerBackdrop";
import { beerOn, tapGlass } from "../../../ui/beerTest";
import { useTilt } from "../../../ui/useTilt";
import Mood from "../../../ui/Mood";
import NightCheck from "../../../ui/NightCheck";
import { wasChecked } from "../../../ui/nightChecked";
import { drinkName, roughUnits } from "../../../ui/plain";
import PlainDrinks from "../../../ui/PlainDrinks";
import { useUnreadCount } from "@/api/notifications";
import { useNearbyLocations } from "@/api/locations/nearby_locations";
import { Loading, ErrorNotice } from "../../../ui/State";
import { toast } from "../../../ui/toast";
import { haptic } from "../../../ui/haptics";
import { nf, currentLang, t, ml as fmtMl, unitWord } from "../../../ui/i18n";
import { fmtSize } from "../../../ui/drinkSizes";
import { useLogDrink } from "../../../ui/useLogDrink";

/** Its numbers stand out. */
const numbers = (text: string) => text.split(/(\d+)/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));

/** Today: what you've had at this bar, and the next thing to do. */
export default function Today() {
  const { userId } = useAuth();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const { data: visit, isPending, isError, error, refetch } = useUserVisitCurrent(userId);
  const { data: today } = useUserVisitStatsByPeriod(userId, thisDay(), "day");
  const { data: todays } = useUserVisitListByPeriod(userId, thisDay(), "day");
  const { at } = useNearbyLocations(1, false);

  // The first day out, the second ("welcome back"), then any other. "Another round" is only for a drink already had today.
  // Blank while it loads, so the words don't change under your eyes.
  const before = useDaysOutBefore(userId);
  const greeting = before.data ?? (before.fetchStatus === "fetching" ? undefined : 2);

  // Who's out goes first, so give it a moment: arriving late, it would push the buttons down under your thumb.
  const mates = useFriendsOut(userId);
  const known = useBuddies(userId); // nobody to invite out before a first mate
  const morning = useMorning();
  const outings = useOutings(), asked = outings.data?.asked ?? [];
  const [waited, setWaited] = useState(false);
  const [beer, setBeer] = useState(beerOn);
  const tilts = useTilt();
  const waiting = usePendingDrinks();
  const plain = useLogDrink();
  const pour = useRef<(next: Kind) => void>(null);
  const { had } = useNight(); // tonight's units, the ones waiting for signal included
  // The seventh quick tap turns the beer on or off; the others only make the glass wobble.
  const glass = rocking(() => {
    const on = tilts ? tapGlass() : null;
    if (on === null) return false;
    setBeer(on);
    haptic("thud");
    toast(t(on ? "Beer on tap" : "Beer off"));
    return true;
  });
  useEffect(() => { const id = setTimeout(() => setWaited(true), 700); return () => clearTimeout(id); }, []);

  if (isPending || (!isError && !waited && (known.isPending || (outings.isPending && outings.fetchStatus === "fetching") || (!visit && ((mates.isPending && mates.fetchStatus === "fetching") || morning.coming))))) return <Loading />;
  if (isError) return <div className="page"><ErrorNotice error={error} retry={refetch} /></div>;

  // Logged with no signal: counted too, though they're still on the phone (PendingNote says so).
  const kept = waiting.filter((d) => !d.userId || d.userId === userId).map((d) => ({ ...d, id: d.key }));
  const drinks: any[] = [...(visit?.drinks ?? []), ...kept.filter((d) => d.user_visit_id === visit?.id)];
  const attendees: any[] = visit?.attendees ?? [];
  const ml = (visit?.totalMl ?? 0) + kept.filter((d) => d.user_visit_id === visit?.id).reduce((n, d) => n + d.ml, 0);
  // How many drinks: here, and today.
  const here = drinks.length, inAll = (today?.totalDrinks ?? 0) + kept.filter((d) => +new Date(d.timestamp) >= +thisDay()).length;
  // The last one: here, or at the bar before if nothing's been drunk here yet.
  const latest = (list: any[]) => [...list].sort((a, b) => (a.timestamp > b.timestamp ? 1 : -1)).at(-1);
  const lastDrink: any = latest(drinks) ?? latest(((todays?.visits as any[] | undefined) ?? []).flatMap((v) => v.drinks ?? []));
  const drunk = drinks.length > 0 || (!!lastDrink && (today?.totalUnits ?? 0) > 0);
  // "One more" is judged on another of it.
  // Different bars today, this one included; home and away aren't bars. Said from the second on.
  const bars = new Set(((todays?.visits as any[] | undefined) ?? []).map((v) => v.location?.id).filter((id) => id != null && id !== LOCATION_HOME_ID && id !== LOCATION_AWAY_ID)).size;
  const places = bars > 1 ? <small>{t("in %{n} places", { n: bars })}</small> : null;
  // On a line of its own: it's what the life bar counts.
  const rough = !!today?.rough || drinks.some((d) => d.plain);
  const unitsLine = <span className="today-units">{t("Total units:")} {rough ? `${t("about")} ` : ""}<b><CountUp value={roughUnits(Math.max(had ?? 0, visit?.totalUnits ?? 0), rough)} pop /></b></span>;

  const select = (key: string, value: unknown) => queryClient.setQueryData(["selected", key], value);
  const logDrink = () => {
    const last = drinks.at(-1) ?? lastDrink;
    select("drink", last ? { id: last.drink_id, name: last.name } : null);
    select("location", visit!.location);
    rollAway(() => router.push("/check-in/drink"));
  };
  const addPeople = () => {
    select("users", attendees);
    select("location", visit!.location);
    rollAway(() => router.push({ pathname: "/check-in/people", params: { direct: "true" } }));
  };
  const moveOn = (place?: any) => {
    // Moving on: the step opens on its list, not on the bar being left.
    select("location", place ?? null);
    if (!visit) {
      select("users", []);
      select("drinks", []);
    }
    rollAway(() => router.push("/check-in/place"));
  };
  // Not out yet, but in a bar by the look of it: a one-tap start (the check-in screen opens with it picked).
  const nearest: any = visit ? null : at;
  const q = currentLang() === "fr" ? "\u202f?" : "?";

  // Said in drinks: quicker to read than pints and ml, which the calendar has.
  const all = Math.max(inAll, here);
  const soFar = <>{t("You've had")} {numbers(t(all === 1 ? "%{n} drink today" : "%{n} drinks today", { n: all }))}{places}{unitsLine}</>;
  // At home or out of town: "You're at home", not "You're at At home".
  const away = visit && !visit.location.label ? notAPlace(visit.location.id) : null;
  const canGoHome = (today?.totalUnits ?? 0) > 0 || ml > 0;
  const out = !!visit || canGoHome;
  const invite = known.buddies.length || known.error || asked.length ? (
    <Link href="/invite-out" className="invite-out">
      <Icon name="paper-plane" size={15} />
      <span>{t("Ask mates to join you")}<AskedOut asked={asked} /></span>
    </Link>
  ) : null;
  const say = (key: string) => getString(`home.action_buttons.${key}`);
  const withWho = attendees.length === 0 ? say("no_users.title") : attendees.length === 1 ? say("users.title") : (getString as any)("home.action_buttons.users.title_plural", { count: attendees.length });

  return (
    <div className="page today">
      {/* It's all in the tilting: without it, no beer. */}
      {beer && tilts ? <BeerBackdrop /> : null}
      <LifeBar />
      {!visit ? <MorningAfter {...morning} /> : null}
      <Outings visit={visit} />
      {/* Not out yet: where your mates are helps you choose. At a bar, your glass comes first. */}
      {!visit ? <FriendsOut max={2} /> : null}
      <section className="today-glass" aria-label={away ? `${t("You're")} ${away}` : visit ? `${t("You're at")} ${placeName(visit.location)}` : t("Today")}>
        {!visit && me?.f_name ? <p className="today-hi">{greeting === undefined ? "\u00a0" : t(greeting === 1 ? "Welcome back, %{name}!" : "Hi %{name}!", { name: me.f_name })}</p> : null}
        <div className="today-where">
          {!visit && all ? null : <p>{!visit ? t("Today") : away ? t("You're") : t("You're at")}</p>}
          {visit ? <PlaceLink id={visit.location.id} className="today-place">{away ?? placeName(visit.location)}</PlaceLink>
            // Between two bars, or after the last one: what today adds up to.
            : all ? <p className="today-amount">{soFar}</p>
            : <p className="today-place">{!today ? "\u00a0" : t("nothing yet")}</p>}
          {visit && !here ? <p className="today-none">{t(all ? "nothing here yet" : "nothing yet")}</p> : null}
        </div>
        {me?.ninja ? <Link href="/settings" className="today-private"><Icon name="ninja" size={16} /> {t("Ninja mode")}</Link> : visit?.is_private ? <p className="today-private"><Icon name="ninja" size={16} /> {t("Private visit")}</p> : null}
        <TodayGlass units={visit?.totalUnits ?? 0} drunk={ml > 0} touch={glass} pour={pour} />
        {here ? (
          <p className="today-amount">
            {t("You've had")}{" "}
            {numbers(t(here === 1 ? "%{n} drink here" : "%{n} drinks here", { n: here }))}
            {all > here ? <small className="today-all">{t("That's")} <b><CountUp value={all} pop /></b> {t(bars > 1 ? "today, in %{n} places" : "today", { n: bars })}</small> : null}
            {unitsLine}
          </p>
        ) : visit && all ? (
          // A new bar, but not the first of the day: what's already been drunk stays in sight.
          <p className="today-amount">{soFar}</p>
        ) : visit ? null : <p className="today-amount today-ready">{greeting === undefined || !today ? "\u00a0" : all ? t("Ready for another round?") : greeting === 0 ? say("first.title") : t("Fancy a drink?")}</p>}
        <PendingNote />
        {/* With no life left, the way home is right by the glass; otherwise it comes last. */}
        {canGoHome ? <GetHome /> : null}
      </section>

      <div className="today-go">
        {visit ? (
          <>
            <div className="today-row">
              {/* Orange for the first one; after that, orange is "again". */}
              <BigButton tone={drunk ? "ink" : "tint"} className="today-log" onClick={logDrink} sub={say("drinks.subtitle")}>{say(drunk ? "drinks.title" : "no_drinks.title")}</BigButton>
              {drunk ? <SameAgain visit={visit} last={lastDrink} /> : null}
            </div>
            <PlainDrinks title sizes disabled={plain.isPending} onPick={(d) => { pour.current?.(d.plain); plain.log(visit, d, d.ml, { label: `${t("Logged")} · ${fmtSize(d.ml)}` }); }} />
            {/* The less usual two share a row. Black while it's the next thing to do: just arrived, nobody added yet. */}
            <div className="today-pair">
              <BigButton tone={attendees.length || drinks.length ? "grey" : "ink"} onClick={addPeople}>{withWho.split(/(\d+)/).map((part: string, i: number) => (i % 2 ? <b key={i}>{part}</b> : part))}</BigButton>
              <BigButton tone="grey" onClick={() => moveOn()}>{say("location.title")}</BigButton>
            </div>
          </>
        ) : (
          <BigButton tone="tint" className="today-checkin" onClick={() => moveOn()}>{say("first.subtitle")}</BigButton>
        )}
        {nearest ? (
          <button type="button" className="today-near" onClick={() => { haptic(); moveOn(nearest); }}>
            <span>{t("Looks like you're at")} <b>{nearest.name}</b>{q}</span>
          </button>
        ) : null}
      </div>
      {invite}
      {canGoHome ? <GetHome /> : null}
      {visit ? <FriendsOut except={attendees.map(String)} at={visit.location?.id} /> : null}
      <NoMatesYet />
      {/* The first day, once there's a drink: what notifications are for makes sense by then. */}
      {here && greeting === 0 ? <AlertsOffer once /> : null}
    </div>
  );
}

/** Your glass, on a circle that gives way to the check-in steps'. The arrows slide another kind along the bar. `pour`: another drink of that kind; its glass comes first if another is there. */
function TodayGlass({ units, drunk, touch, pour }: { units: number; drunk: boolean; touch: HTMLAttributes<HTMLSpanElement>; pour: Ref<(next: Kind) => void> }) {
  const circle = useCircle<HTMLSpanElement>("today");
  const [kind, setKind] = useState(savedGlass);
  const slid = useRef<1 | -1 | null>(null);
  useLayoutEffect(() => {
    if (slid.current && circle.current) slideIn(circle.current, slid.current);
    slid.current = null;
  }, [kind, circle]);
  const show = (next: Kind, by: 1 | -1) => {
    const to = by === 1 ? -1 : 1;
    if (circle.current) sendOff(circle.current, to);
    slid.current = to;
    saveGlass(next);
    setKind(next);
  };
  /** The next one comes from the side of the arrow. */
  const change = (by: 1 | -1) => show(KINDS[(KINDS.indexOf(kind) + by + KINDS.length) % KINDS.length], by);
  const wait = useRef(0);
  useEffect(() => () => clearTimeout(wait.current), []);
  useImperativeHandle(pour, () => (next) => {
    clearTimeout(wait.current);
    if (next === kind) return nextGlass();
    // From the side where it's closer, as the arrows would.
    const on = (KINDS.indexOf(next) - KINDS.indexOf(kind) + KINDS.length) % KINDS.length;
    show(next, on <= KINDS.length / 2 ? 1 : -1);
    // The first drink here isn't followed by another: it just fills its glass.
    if (units) wait.current = window.setTimeout(nextGlass, LANDED);
  });
  const arrow = (by: 1 | -1) => (
    <button type="button" className="glass-arrow" aria-label={t(by === 1 ? "Next glass" : "Previous glass")} onClick={() => change(by)}>
      <svg viewBox="0 0 14 18" width="14" height="18" aria-hidden="true" style={by === 1 ? undefined : { transform: "scaleX(-1)" }}><path d="M3 3 11 9 3 15Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /></svg>
    </button>
  );
  return <div className="glass-bar">{arrow(-1)}<AnyGlass ref={circle} kind={kind} units={units} drunk={drunk} size={82} touch={touch} />{arrow(1)}</div>;
}

/** Drinks logged without signal, still waiting to be sent. */
function PendingNote() {
  const pending = usePendingDrinks();
  if (!pending.length) return null;
  return <p className="pending-note" role="status"><i className="fa-solid fa-cloud-arrow-up" aria-hidden="true" /> {t("%{n} waiting to send", { n: pending.length })}</p>;
}

/** Last night, until the evening for late risers: what was logged, and how it was. `coming`: still being asked for. */
function useMorning() {
  const { userId } = useAuth();
  const hour = new Date().getHours(), morning = hour >= 6 && hour < 20;
  const yesterday = subDays(startOfDay(new Date()), 1);
  const nights = useUserVisitListByPeriod(userId, yesterday, "day");
  const mood = useWellbeing(format(yesterday, "dd/MM/yyyy"));
  const wait = (x: { isPending: boolean; fetchStatus: string }) => x.isPending && x.fetchStatus === "fetching";
  return { yesterday, morning, visits: ((nights.data as any)?.visits ?? []) as any[], mood: mood.data, coming: morning && (wait(nights) || wait(mood)) };
}

/** The day after a night out, and not once you're out again: anything missing, then one tap to say how you feel. */
function MorningAfter({ yesterday, morning, visits, mood }: ReturnType<typeof useMorning>) {
  const night = format(yesterday, "dd/MM/yyyy");
  const [checked, setChecked] = useState(() => wasChecked(night));
  // null: we know there's none yet. Undefined is still loading.
  if (!morning || !visits.length || mood !== null) return null;
  if (!checked) return <NightCheck night={night} visits={visits} onDone={() => setChecked(true)} />;
  return <Mood date={yesterday} title={t("How are you feeling after last night?")} className="morning-card" once />;
}

/** Log the last drink again in one tap. It names what it repeats; the toast can undo it. */
function SameAgain({ visit, last }: { visit: any; last: any }) {
  const { getString } = useStrings();
  const { log, isPending } = useLogDrink();
  const again = () => {
    if (!last || isPending) return;
    nextGlass();
    log(visit, { id: last.drink_id, name: drinkName(last) }, last.ml, { label: t("Another one logged") });
  };
  const what = last ? `${drinkName(last)} · ${fmtMl(last.ml)}` : "";
  return (
    <BigButton small tone="tint" className="same-again" onClick={again} disabled={isPending} label={`${getString("home.latest_visit.same_again")}: ${what}`} sub={drinkName(last) || undefined}>
      {getString("home.latest_visit.same_again")}
    </BigButton>
  );
}
