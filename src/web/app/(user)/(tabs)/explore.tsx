import type { ReactElement } from "react";
import { useMemo, useState } from "react";
import { useDrinkList } from "@/api/drinks";
import { useLocationList } from "@/api/locations";
import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";
import { useUserList } from "@/api/users";
import { normalizeString } from "@/helpers/normalizeString";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen, useLocalSearchParams } from "../../../router";
import { SearchInput, Segmented } from "../../../ui/Field";
import { DrinkRow, LocationRow, UserRow } from "../../../ui/rows";
import { Empty, ErrorNotice, Section, SkeletonList } from "../../../ui/State";
import { IconButton } from "../../../ui/Button";
import { FEATURES } from "../../../ui/features";
import Avatar from "../../../ui/Avatar";
import { useFriendsOut } from "@/api/visits";
import { nearMiss } from "@/api/searches/drinkSearch";
import { formatDistanceStrict } from "date-fns";
import { fr } from "date-fns/locale";
import Icon from "../../../ui/Icon";
import { t } from "../../../ui/i18n";
import { toast } from "../../../ui/toast";
import { useUserVisitCurrent, useRecentActivityByPlace } from "@/api/visits";
import ExploreMap from "../../../ui/ExploreMap";
import { useDrinkListByLocation } from "@/api/drinks/drinks_by_location";
import { useCoordinates } from "@/api/geolocalisation/coords";
import { useUserRelationships } from "@/api/friends";

/** Straight-line metres between two points. */
function metres(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const x = Math.sin(r(b.latitude - a.latitude) / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - a.longitude) / 2) ** 2;
  return 6371e3 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

type Tab = "drinks" | "locations" | "users";
const KEY = "@recent_items";
const MAX_RECENT = 5;
const MAX_SUGGESTED = 12;

type Recent = Record<Tab, any[]>;
const idOf = (tab: Tab, x: any) => String(tab === "users" ? x.user_id : x.id);
function loadRecent(): Recent {
  try {
    return { drinks: [], locations: [], users: [], ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { drinks: [], locations: [], users: [] };
  }
}

/** Explore: search drinks, places and people; what you opened lately first. */
export default function Explore() {
  const { getString } = useStrings();
  const { tab: tabParam, view } = useLocalSearchParams<{ tab?: Tab; view?: string }>();
  const tab: Tab = tabParam === "locations" || tabParam === "users" ? tabParam : "drinks";
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<Recent>(loadRecent);

  const open = (t: Tab, item: any, href: string) => {
    const next = { ...recent, [t]: [item, ...recent[t].filter((x) => idOf(t, x) !== idOf(t, item))].slice(0, MAX_RECENT) };
    setRecent(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    router.push(href);
  };
  const clearRecent = () => {
    const before = recent;
    const next = { ...recent, [tab]: [] };
    setRecent(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    toast(t("Recent searches cleared"), "success", {
      action: { label: t("Undo"), run: () => { setRecent(before); localStorage.setItem(KEY, JSON.stringify(before)); } },
    });
  };

  return (
    <>
      <Screen options={{
        headerShown: true,
        title: t("Explore"),
        headerTitleAlign: "center",
        // Crawls has no tab on phones; it lives here, a tap from search.
        headerRight: FEATURES.crawls ? () => <IconButton href="/crawls" label={t("Crawls")} icon={<Icon name="person-walking" />} className="phone-only" /> : undefined,
      }} />
      <div className="page page--wide explore">
        <div className="explore-bar">
          <SearchInput value={query} onChange={setQuery} placeholder={t(tab === "users" ? "Name or username" : tab === "locations" ? "Bar, address, type…" : "Beer, brewery, style…")} label={t(tab === "users" ? "Search people" : tab === "locations" ? "Search locations" : "Search drinks")} />
          <Segmented<Tab>
            label={t("What to explore")}
            value={tab}
            onChange={(k) => router.replace({ pathname: "/explore", params: { tab: k } })}
            options={[
              { value: "drinks", label: getString("explore.drinks") },
              { value: "locations", label: getString("explore.locations") },
              { value: "users", label: getString("explore.users") },
            ]}
          />
        </div>
        {!query && !(tab === "locations" && view !== "list") ? <FriendsOut /> : null}
        {tab === "drinks" ? <Drinks query={query} recent={recent.drinks} open={(d) => open("drinks", d, `/drinks/${d.id}`)} clear={clearRecent} /> : null}
        {tab === "locations" ? <Locations query={query} recent={recent.locations} open={(l) => open("locations", l, `/locations/${l.id}`)} clear={clearRecent} /> : null}
        {tab === "users" ? <Users query={query} recent={recent.users} open={(u) => open("users", u, `/users/${u.username}`)} clear={clearRecent} /> : null}
      </div>
    </>
  );
}

type PaneProps = { query: string; recent: any[]; open: (x: any) => void; clear: () => void };

/** The shared shape of the three panes: results when searching; recent + suggested otherwise. */
function Pane({ query, recent, all, matches, row, isPending, error, recentTitle, suggestedTitle, clear, idKey = "id", newHref, rank }: PaneProps & {
  all: any[] | undefined; matches: (x: any, q: string) => boolean; row: (x: any) => ReactElement; isPending: boolean; error: unknown;
  recentTitle: string; suggestedTitle: string; idKey?: string; newHref?: string;
  /** Puts the list in suggestion order; without it the section is honestly "everything". */
  rank?: (list: any[]) => any[];
}) {
  const { getString } = useStrings();
  const list = all ?? [];
  // Recent items that still exist, as they are now
  const byId = useMemo(() => new Map(list.map((x) => [String(x[idKey]), x])), [list, idKey]);
  const recentNow = recent.map((r) => byId.get(String(r[idKey]))).filter(Boolean);
  const recentIds = new Set(recentNow.map((x: any) => String(x[idKey])));
  const results = useMemo(() => {
    const q = normalizeString(query.trim());
    return q ? list.filter((x) => matches(x, q)).slice(0, 30) : [];
  }, [list, query]);
  const suggested = (rank ? rank(list) : list).filter((x) => !recentIds.has(String(x[idKey]))).slice(0, MAX_SUGGESTED);
  const grid = (items: any[]) => <ul className="list list--cards grid grid--2 grid--3">{items.map((x) => <li key={String(x[idKey])}>{row(x)}</li>)}</ul>;

  if (error) return <ErrorNotice error={error} />;
  if (isPending) return <SkeletonList rows={6} />;
  if (query.trim()) {
    return results.length ? <Section title={getString("explore.search_results")}>{grid(results)}</Section> : (
      <Empty title={getString("explore.no_results")} action={newHref ? <button type="button" className="btn btn--small" onClick={() => router.push(newHref)}>{t("Add “%{q}”", { q: query.trim() })}</button> : undefined} />
    );
  }
  return (
    <>
      {recentNow.length ? <Section title={recentTitle} link={<button type="button" className="section-link" onClick={clear}>{t("Clear")}</button>}>{grid(recentNow)}</Section> : null}
      {suggested.length ? <Section title={suggestedTitle}>{grid(suggested)}</Section> : <Empty title={t("Nothing here yet")} />}
    </>
  );
}

function Drinks(p: PaneProps) {
  const { getString } = useStrings();
  const { userId } = useAuth();
  const { data, isPending, error } = useDrinkList();
  // At a bar: what's poured there first. Otherwise the list is just every drink.
  const { data: current } = useUserVisitCurrent(userId);
  const barId = current?.location?.id;
  const { data: atBar } = useDrinkListByLocation(barId ? Number(barId) : undefined);
  const served = useMemo(() => new Set(((atBar as any[]) ?? []).map((d: any) => String(d.id))), [atBar]);
  const rank = served.size ? (list: any[]) => [...list].sort((a, b) => Number(served.has(String(b.id))) - Number(served.has(String(a.id)))) : undefined;
  return (
    <Pane {...p} all={data} isPending={isPending} error={error} newHref="/drinks/new" rank={rank}
      recentTitle={getString("explore.recent_drinks")} suggestedTitle={served.size ? t("Poured at %{bar}", { bar: current?.location?.name ?? "" }) : t("All drinks")}
      matches={(d, q) => [d.name, d.brewery, d.type?.name, d.subtype?.name].some((s) => normalizeString(s ?? "").includes(q)) || (q.length >= 4 && nearMiss(normalizeString(d.name), q))}
      row={(d) => <DrinkRow drink={d} onClick={() => p.open(d)} />} />
  );
}

function Locations(p: PaneProps) {
  const { getString } = useStrings();
  const { data, isPending, error } = useLocationList();
  // "Home / Shop" and "Away" are check-in choices, not places to explore.
  const real = (l: any) => l.id !== LOCATION_HOME_ID && l.id !== LOCATION_AWAY_ID;
  // Nearest first, with how far each one is.
  const { coords } = useCoordinates();
  const places = useMemo(() => (data ?? []).filter(real).map((l: any) =>
    coords && l.latitude != null && l.longitude != null ? { ...l, distance: metres(coords as any, { latitude: Number(l.latitude), longitude: Number(l.longitude) }) } : l,
  ), [data, coords]);
  const near = places.some((l: any) => l.distance != null);
  // Not searching: the places as a map (the list is one tap away).
  const { view } = useLocalSearchParams<{ view?: string }>();
  const { data: activity = [] } = useRecentActivityByPlace();
  const me = coords && (coords as any).accuracy > 0 ? { latitude: Number((coords as any).latitude), longitude: Number((coords as any).longitude) } : null;
  if (!p.query.trim() && view !== "list") {
    if (isPending) return <SkeletonList rows={4} />;
    if (error) return <ErrorNotice error={error} />;
    return <ExploreMap places={places} activity={activity} me={me} onList={() => router.replace({ pathname: "/explore", params: { tab: "locations", view: "list" } })} />;
  }
  const rank = near ? (list: any[]) => [...list].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity)) : undefined;
  return (
    <>
    {!p.query.trim() ? <button type="button" className="map-chip map-chip--switch" onClick={() => router.replace({ pathname: "/explore", params: { tab: "locations" } })}><Icon name="map" size={14} /> {t("Map")}</button> : null}
    <Pane {...p} recent={p.recent.filter(real)} all={places} isPending={isPending} error={error} newHref="/locations/new" rank={rank}
      recentTitle={getString("explore.recent_locations")} suggestedTitle={near ? t("Near you") : t("All places")}
      matches={(l, q) => [l.name, l.address, l.type?.name].some((s) => normalizeString(s ?? "").includes(q))}
      row={(l) => <LocationRow location={l} onClick={() => p.open(l)} />} />
    </>
  );
}

function Users(p: PaneProps) {
  const { getString } = useStrings();
  const { userId } = useAuth();
  const { data, isPending, error } = useUserList();
  // Suggestions are people you don't follow yet.
  const { data: following } = useUserRelationships(userId, "friends");
  const followed = useMemo(() => new Set(((following as any[]) ?? []).map((f: any) => String(f.user_id))), [following]);
  const others = useMemo(() => (data ?? []).filter((u: any) => u.user_id !== userId), [data, userId]);
  const rank = (list: any[]) => list.filter((u: any) => !followed.has(String(u.user_id)));
  return (
    <Pane {...p} all={others} isPending={isPending} error={error} idKey="user_id" rank={rank}
      recentTitle={getString("explore.recent_users")} suggestedTitle={getString("explore.suggested_users")}
      matches={(u, q) => [u.username, u.f_name, u.l_name, `${u.f_name} ${u.l_name}`].some((s) => normalizeString(s ?? "").includes(q))}
      row={(u) => <UserRow user={u} onClick={() => p.open(u)} />} />
  );
}

/** Who you follow is out right now, and where: one tap to their bar. */
function FriendsOut() {
  const { userId } = useAuth();
  const { language } = useStrings();
  const { data = [] } = useFriendsOut(userId);
  if (!data.length) return null;
  return (
    <section className="out-now" aria-labelledby="out-now-title">
      <h2 className="out-now-title" id="out-now-title"><span className="out-now-dot" aria-hidden="true" /> {t("Mates out now")}</h2>
      <ul className="out-now-list">
        {data.map((f) => (
          <li key={f.user_id}>
            <Link href={`/locations/${f.location.id}`} className="out-now-item">
              <Avatar userId={f.user_id} size={40} />
              <span className="out-now-text">
                <b>@{f.username}</b>
                <span>{f.location.name}</span>
                <span className="out-now-since">{formatDistanceStrict(new Date(f.since), new Date(), { locale: language === "fr" ? fr : undefined })}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
