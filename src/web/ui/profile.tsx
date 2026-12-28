/** Profile parts shared by Me and other people's pages. */
import { thisDay } from "@/helpers/night";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CountUp } from "./motion";
import { useSwipe } from "./swipe";
import { addDays, addMonths, addWeeks, differenceInHours, differenceInYears, format, formatDistanceToNow, isSameDay, isSameMonth, isSameWeek, subDays } from "date-fns";
import { fr } from "date-fns/locale";
import { useUserRelationships } from "@/api/friends";
import { useUserVisitLatest } from "@/api/visits";
import { useUserVisitCount, useUserVisitStats, useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useUserFavouriteDrinksList } from "@/api/favourites/drinks";
import { useUserFavouriteLocationsList } from "@/api/favourites/locations";
import { useUserWellbeingHistory } from "@/api/wellbeing";
import { analyzeWellbeingThresholds } from "@/helpers/wellbeingAnalysis";
import { WELLBEING_STATES } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { Link, router } from "../router";
import Avatar from "./Avatar";
import BeerAmount from "./drink/BeerAmount";
import { Dancers, Glass } from "./StepArt";
import Icon from "./Icon";
import { Card, Stats } from "./detail";
import { Segmented } from "./Field";
import { FollowButton } from "./rows";
import { t, units, nf } from "./i18n";

/** How far Me scrolls while its top straightens: the icons' way up to the corners (.me-corners in app.css). */
const ME_TRAVEL = 133.4;

/** Turns the slanted top as the page scrolls: --p goes from 0 to 1, --q on to 2.5 (app.css). `corners`: Me's two buttons. */
function useSlant() {
  const head = useRef<HTMLElement>(null);
  const corners = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    // The tallest the window gets at this width: a phone browser's bars come and go while scrolling, and must not
    // change how far there is to go.
    let width = 0;
    let tallest = 0;
    const update = () => {
      if (!head.current) return;
      tallest = innerWidth === width ? Math.max(tallest, innerHeight) : innerHeight;
      width = innerWidth;
      // A page a little too short to scroll that far finishes at its end instead.
      const room = document.documentElement.scrollHeight - tallest;
      const travel = room > 60 ? Math.min(ME_TRAVEL, room) : ME_TRAVEL;
      const far = Math.max(-head.current.getBoundingClientRect().top / travel, 0);
      // --p stops with the buttons in their corners; --q goes on, so the slant turns until it's out of sight.
      const set = (el: HTMLElement | null, name: string, max: number) => {
        const to = String(Math.min(far, max));
        if (el && el.style.getPropertyValue(name) !== to) el.style.setProperty(name, to);
      };
      set(head.current, "--p", 1);
      set(corners.current, "--p", 1);
      set(head.current, "--q", 2.5);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return { head, corners };
}

/** Someone else's header: Me's slanted top and photo, moving the same way, with the button to buddy up. It holds the way back: the page has no bar. */
export function ProfileHeader({ user }: { user: any }) {
  const { language } = useStrings();
  const { head } = useSlant();
  const name = [user.f_name, user.l_name].filter(Boolean).join(" ");
  return (
    <header className="me-head" ref={head}>
      <div className="me-top">
        <button type="button" className="icon-btn" aria-label={t("Back")} onClick={router.back}><i className="fa-solid fa-arrow-left" aria-hidden="true" /></button>
        <p>{user.created_at ? <>{t("Joined in")}<b>{format(new Date(user.created_at), "MMM yyyy", { locale: language === "fr" ? fr : undefined })}</b></> : null}</p>
      </div>
      <div className="me-photo"><Avatar userId={user.user_id} size={136} /></div>
      <h1 className="me-name">{name || user.username}</h1>
      {name ? <p className="me-user">@{user.username}</p> : null}
      <dl className="profile-counts">
        <Count userId={user.user_id} username={user.username} type="followers" />
        <Count userId={user.user_id} username={user.username} type="friends" />
      </dl>
      <FollowButton userId={user.user_id} />
      <LastSeen userId={user.user_id} />
    </header>
  );
}

const SIGN: Record<string, string> = { male: "mars", female: "venus", "non-binary": "genderless" };

/**
 * Me: a white top cut on a slant, your photo across it, Settings and your buddies either side.
 * Scrolling down levels the slant and takes the two buttons to the top corners, where they stay (--p, 0 to 1).
 */
export function MeHeader({ user }: { user: any }) {
  const { getString, language } = useStrings();
  const { data: last } = useUserVisitLatest(user.user_id);
  const locale = language === "fr" ? fr : undefined;
  const age = user.dob ? differenceInYears(new Date(), new Date(user.dob)) : null;
  const facts = [
    SIGN[user.gender] ? <Icon key="sign" name={SIGN[user.gender]} label={t(user.gender === "male" ? "Male" : user.gender === "female" ? "Female" : "Non-binary")} /> : null,
    age ? <span key="age">{age}</span> : null,
  ].filter(Boolean);
  const { head, corners } = useSlant();
  return (
    <>
    <nav className="me-corners" ref={corners} aria-label={t("Me")}>
      <Link href="/stats" className="me-round" aria-label={t("Stats")}><Icon name="chart-simple" size={20} /></Link>
      <Link href="/settings" className="me-round" aria-label={t("Settings")}><Icon name="gear" size={22} /></Link>
    </nav>
    <header className="me-head" ref={head}>
      <div className="me-top">
        <p>{last?.location ? <>{getString("user.last_seen")}<Link href={`/places/${last.location.id}`}>{last.location.name}</Link></> : null}</p>
        <p>{user.created_at ? <>{t("Joined in")}<b>{format(new Date(user.created_at), "MMM yyyy", { locale })}</b></> : null}</p>
      </div>
      <div className="me-photo">
        <Avatar userId={user.user_id} size={136} />
      </div>
      <h1 className="me-name">{[user.f_name, user.l_name].filter(Boolean).join(" ") || user.username}</h1>
      <p className="me-user">@{user.username}</p>
      {facts.length ? <p className="me-facts">{facts}</p> : null}
      <dl className="profile-counts">
        <Count userId={user.user_id} type="followers" />
        <Count userId={user.user_id} type="friends" />
      </dl>
    </header>
    </>
  );
}

/** `username`: someone else's; left out, the count is yours. */
function Count({ userId, username, type }: { userId: string; username?: string; type: "followers" | "friends" }) {
  const { getString } = useStrings();
  const { data } = useUserRelationships(userId, type);
  return (
    <div>
      <dt>{getString(type === "followers" ? "user.followers_label" : "user.following_label")}</dt>
      <dd><Link href={`${username ? `/@${username}` : "/me"}/relationships?type=${type}`} className="count-link">{data?.length ?? 0}</Link></dd>
    </div>
  );
}

/** "● Bar du Port, 2 hours ago" (green within the hour). */
export function LastSeen({ userId }: { userId: string }) {
  const { language } = useStrings();
  const { data } = useUserVisitLatest(userId);
  if (!data?.location || !data.timestamp) return null;
  const fresh = differenceInHours(new Date(), new Date(data.timestamp)) < 1;
  // Still checked in: say "there now, since 18 h 49", not "seen an hour ago".
  const here = data.expires ? new Date(data.expires).getTime() > Date.now() : false;
  const since = format(new Date(data.timestamp), language === "fr" ? "H' h 'mm" : "HH:mm");
  return (
    <p className="last-seen">
      <span className="dot" style={{ background: here || fresh ? "var(--green)" : "var(--tint)" }} aria-hidden="true" />
      <span className="sr-only">{t(here ? "There now:" : "Last seen at")}</span>
      <Link href={`/places/${data.location.id}`} className="bold">{data.location.name}</Link>
      <span className="muted">{here ? t("there now, since %{time}", { time: since }) : formatDistanceToNow(new Date(data.timestamp), { addSuffix: true, locale: language === "fr" ? fr : undefined })}</span>
    </p>
  );
}

/** Check-ins, unique drinks, unique venues. */
export function UserTotals({ userId }: { userId: string }) {
  const { getString } = useStrings();
  const { data: count = 0 } = useUserVisitCount(userId);
  const { data: s } = useUserVisitStats(userId);
  return (
    <Stats items={[
      { icon: <Icon name="calendar-check" />, label: getString("user.checkins"), value: count },
      { icon: <Icon name="beer-glass-full" />, label: getString("user.unique_drinks"), value: s?.totalUniqueDrinks ?? 0 },
      { icon: <Icon name="location-dot" />, label: getString("user.unique_venues"), value: s?.totalUniqueLocations ?? 0 },
    ]} />
  );
}

type Period = "day" | "week" | "month" | "total";

/** Day / Week / Month / Total: how much, where, with how many people. */
export function PeriodStats({ userId }: { userId: string }) {
  const { getString, language } = useStrings();
  const [period, setPeriod] = useState<Period>("day");
  const [date, setDate] = useState(thisDay);
  const locale = language === "fr" ? fr : undefined;
  const byPeriod = useUserVisitStatsByPeriod(userId, date, period === "total" ? "day" : period);
  const total = useUserVisitStats(userId);
  const s: any = period === "total" ? total.data : byPeriod.data;
  const loading = period === "total" ? total.isPending : byPeriod.isPending;

  const dir = useRef<"prev" | "next" | "none">("none");
  const step = (n: number) => (dir.current = n < 0 ? "prev" : "next", setDate((d) => (period === "day" ? addDays(d, n) : period === "week" ? addWeeks(d, n) : addMonths(d, n))));
  const now = thisDay();
  const atNow = period === "day" ? isSameDay(date, now) : period === "week" ? isSameWeek(date, now, { weekStartsOn: 1 }) : isSameMonth(date, now);
  const label = useMemo(() => {
    if (period === "day") return isSameDay(date, now) ? getString("me.today") : isSameDay(date, subDays(now, 1)) ? getString("me.yesterday") : format(date, "EEEE d MMMM", { locale });
    if (period === "week") return atNow ? getString("me.this_week") : `Week of ${format(date, "d MMM", { locale })}`;
    if (period === "month") return atNow ? getString("me.this_month") : format(date, "MMMM yyyy", { locale });
    return getString("me.total");
  }, [period, date, atNow, language]);
  const swipe = useSwipe({ onPrev: () => step(-1), onNext: () => step(1), canPrev: period !== "total", canNext: period !== "total" && !atNow });
  const venues = s?.totalUniqueLocations ?? 0;
  const unitTotal = s?.totalUnits ?? 0;
  const met = s?.totalAttendees ?? 0;
  // What the two drawings show: they wait for the next period's figures, so the glass doesn't drain and refill in between.
  const [drawn, setDrawn] = useState({ ml: 0, met: 0 });
  const ml = Math.round(s?.totalMl ?? 0);
  if (!loading && (drawn.ml !== ml || drawn.met !== met)) setDrawn({ ml, met });

  return (
    <section className="card stack period-card" aria-label={t("Your drinking by period")}>
      <Segmented<Period>
        label={t("Period")}
        value={period}
        onChange={(p) => { dir.current = "none"; setPeriod(p); setDate(thisDay()); }}
        options={(["day", "week", "month", "total"] as Period[]).map((p) => ({ value: p, label: getString(`me.${p}`) }))}
      />
      <div className="period-nav">
        {period !== "total" ? <button type="button" className="icon-btn" aria-label={t("Previous")} onClick={() => step(-1)}><Icon name="chevron-left" /></button> : <span />}
        <p className="bold period-label" aria-live="polite"><span key={label} data-dir={dir.current}>{label}</span></p>
        {period !== "total" ? <button type="button" className="icon-btn" aria-label={t("Next")} onClick={() => step(1)} disabled={atNow}><Icon name="chevron-right" /></button> : <span />}
      </div>
      {/* Swiping anywhere here changes the period, but only the glass moves with the finger:
          the place / units / mates row stays put and its numbers count to the new values. */}
      <div className="swipe-zone" {...swipe.handlers} data-dragging={swipe.dragging || undefined}>
      <div className="swipe-move" style={{ transform: swipe.dx ? `translateX(${swipe.dx}px) rotate(${swipe.dx / 60}deg)` : undefined, opacity: swipe.dx ? 1 - Math.min(Math.abs(swipe.dx) / 400, 0.4) : undefined }}>
        {loading ? <div className="skeleton" style={{ height: 150 }} /> : <div className="amount-swap" key={`${period}-${label}`} data-dir={dir.current}><BeerAmount ml={ml} size={70} /></div>}
      </div>
      <Stats tight items={[
        { icon: <Icon name="location-dot" />, label: getString(venues === 1 ? "me.stat_place" : "me.stat_places"), value: <CountUp value={venues} /> },
        { icon: <Glass ml={drawn.ml} />, label: getString(unitTotal === 1 ? "me.stat_unit" : "me.stat_units"), value: <CountUp value={unitTotal} /> },
        { icon: <Dancers n={drawn.met} />, label: getString(met === 1 ? "me.stat_mate" : "me.stat_mates"), value: <CountUp value={met} /> },
      ]} />
      </div>
    </section>
  );
}

export function Wellbeing() {
  const { data } = useUserWellbeingHistory();
  const thresholds = useMemo(() => (data ? analyzeWellbeingThresholds(data) : []), [data]);
  if (!thresholds.some(Boolean)) return null;
  const fmt = (r: any) => (!r ? "–" : r.min === r.max ? units(r.avg) : t("%{min}–%{max} (avg %{avg})", { min: nf(r.min), max: units(r.max), avg: nf(r.avg) }));
  return (
    <Card title={t("How you felt the next day")} icon={<Icon name="chart-line" />}>
      <dl className="hours">
        {thresholds.map((r, i) => <div key={i}><dt>{WELLBEING_STATES[i].emoji} {t(WELLBEING_STATES[i].label)}</dt><dd>{fmt(r)}</dd></div>)}
      </dl>
    </Card>
  );
}

export function Favourites({ userId }: { userId: string }) {
  const { getString } = useStrings();
  const { data: drinks = [] } = useUserFavouriteDrinksList(userId, 5);
  const { data: places = [] } = useUserFavouriteLocationsList(userId, 5);
  if (!drinks.length && !places.length) return null;
  return (
    <div className="grid grid--2">
      {drinks.length ? (
        <Card title={getString("user.favourite_drinks")} icon={<Icon name="beer-glass-full" />}>
          <ol className="found-at">{drinks.map((f: any) => f.drink ? <li key={f.drink.id}><Link href={`/drinks/${f.drink.id}`} className="bold">{f.drink.name}</Link>{f.drink.brewery && f.drink.brewery.toLowerCase() !== String(f.drink.name).toLowerCase() ? <span className="muted"> · {f.drink.brewery}</span> : null}</li> : null)}</ol>
        </Card>
      ) : null}
      {places.length ? (
        <Card title={getString("user.favourite_locations")} icon={<Icon name="location-dot" />}>
          <ol className="found-at">{places.map((f: any) => f.location ? <li key={f.location.id}><Link href={`/places/${f.location.id}`} className="bold">{f.location.name}</Link></li> : null)}</ol>
        </Card>
      ) : null}
    </div>
  );
}
