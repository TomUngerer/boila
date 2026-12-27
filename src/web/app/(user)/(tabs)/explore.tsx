import type { ReactElement } from "react";
import { useMemo, useState, useEffect, useRef } from "react";
import { useDrinkList } from "@/api/drinks";
import { useLocationList } from "@/api/locations";
import { LOCATION_AWAY_ID, LOCATION_HOME_ID } from "@/constants/Data";
import { useUserList } from "@/api/users";
import { normalizeString } from "@/helpers/normalizeString";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, useLocalSearchParams } from "../../../router";
import { SearchInput, Segmented } from "../../../ui/Field";
import { DrinkRow, LocationRow, UserRow } from "../../../ui/rows";
import { Empty, ErrorNotice, Section, SkeletonList } from "../../../ui/State";
import Avatar from "../../../ui/Avatar";
import BigButton from "../../../ui/BigButton";
import { useFriendsOut } from "@/api/visits";
import { nearMiss } from "@/api/searches/drinkSearch";
import { abvRange } from "../../../ui/abvQuery";
import { formatDistanceStrict } from "date-fns";
import { fr } from "date-fns/locale";
import Icon from "../../../ui/Icon";
import { t } from "../../../ui/i18n";
import { toast } from "../../../ui/toast";
import { useUserVisitCurrent } from "@/api/visits";
import ExploreMap, { PlaceChips } from "../../../ui/ExploreMap";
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

/**
 * On phones the search box sits at the bottom, above the tab bar. While the keyboard is open the tab bar goes
 * (html[data-keyboard]) and the box sits on the keyboard. Android shrinks the page for its keyboard; an iPhone covers
 * the page instead, so there the box is moved up by what is covered. A keyboard is more than 200px: Chrome on
 * Android's own two bars take 136px as they slide, and nothing must move for those.
 */
function useAboveKeyboard() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    const root = document.documentElement;
    if (!vv) return;
    let up = false;
    let width = 0;
    let tallest = 0;
    const update = () => {
      const box = ref.current;
      if (!box) return;
      tallest = innerWidth === width ? Math.max(tallest, innerHeight) : innerHeight;
      width = innerWidth;
      const covered = vv.scale > 1.01 ? 0 : Math.round(innerHeight - vv.height - vv.offsetTop);
      // Opens while typing; then stays until the keyboard has gone, so nothing flashes on the way down.
      up = (covered > 200 || tallest - innerHeight > 200) && (up || box.contains(document.activeElement)) && matchMedia("(max-width: 699px)").matches;
      box.style.bottom = up && covered > 200 ? `${covered}px` : "";
      root.toggleAttribute("data-keyboard", up);
    };
    update();
    addEventListener("resize", update);
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      removeEventListener("resize", update);
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      root.removeAttribute("data-keyboard");
    };
  }, []);
  return ref;
}

/** Explore: search drinks, places and people; what you opened lately first. */
export default function Explore() {
  const { getString } = useStrings();
  const { tab: tabParam, view } = useLocalSearchParams<{ tab?: Tab; view?: string }>();
  const tab: Tab = tabParam === "locations" || tabParam === "users" ? tabParam : "drinks";
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<Recent>(loadRecent);
  const searchBox = useAboveKeyboard();

  const open = (kind: Tab, item: any, href: string) => {
    const next = { ...recent, [kind]: [item, ...recent[kind].filter((x) => idOf(kind, x) !== idOf(kind, item))].slice(0, MAX_RECENT) };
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
      {/* Over the map, the bar fades out into it (from the middle of the tabs down). */}
      <div className="page page--wide explore picker slab" data-tab={tab} data-over-map={tab === "locations" && !query.trim() && view !== "list" ? "true" : undefined}>
        <div className="explore-bar">
          <div className="explore-search" ref={searchBox}>
            <SearchInput value={query} onChange={setQuery} placeholder={t(tab === "users" ? "Name or username" : tab === "locations" ? "Bar, address, type…" : "Beer, brewery, style, 5%…")} label={t(tab === "users" ? "Search people" : tab === "locations" ? "Search locations" : "Search drinks")} />
          </div>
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
function Pane({ query, recent, all, matches, row, isPending, error, recentTitle, suggestedTitle, clear, idKey = "id", newHref, rank, order }: PaneProps & {
  all: any[] | undefined; matches: (x: any, q: string) => boolean; row: (x: any) => ReactElement; isPending: boolean; error: unknown;
  recentTitle: string; suggestedTitle: string; idKey?: string; newHref?: string;
  /** Puts the list in suggestion order; without it the section is honestly "everything". */
  rank?: (list: any[]) => any[];
  /** Puts search results in an order for this search (drinks by strength for "5%"). */
  order?: (results: any[], q: string) => any[];
}) {
  const { getString } = useStrings();
  const list = all ?? [];
  // Recent items that still exist, as they are now
  const byId = useMemo(() => new Map(list.map((x) => [String(x[idKey]), x])), [list, idKey]);
  const recentNow = recent.map((r) => byId.get(String(r[idKey]))).filter(Boolean);
  const recentIds = new Set(recentNow.map((x: any) => String(x[idKey])));
  const results = useMemo(() => {
    const q = normalizeString(query.trim());
    if (!q) return [];
    const found = list.filter((x) => matches(x, q));
    return (order ? order(found, q) : found).slice(0, 30);
  }, [list, query]);
  const suggested = (rank ? rank(list) : list).filter((x) => !recentIds.has(String(x[idKey]))).slice(0, MAX_SUGGESTED);
  const grid = (items: any[]) => <ul className="list list--cards list--panel grid grid--2 grid--3">{items.map((x) => <li key={String(x[idKey])}>{row(x)}</li>)}</ul>;

  if (error) return <ErrorNotice error={error} />;
  if (isPending) return <SkeletonList rows={6} />;
  if (query.trim()) {
    return results.length ? <Section title={getString("explore.search_results")}>{grid(results)}</Section> : (
      <Empty title={getString("explore.no_results")} action={newHref ? <BigButton onClick={() => router.push(newHref)}>{t("Add “%{q}”", { q: query.trim() })}</BigButton> : undefined} />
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
      matches={(d, q) => {
        // "5%", ">6", "4-6": drinks of that strength, as well as any whose name has it ("Pastis 51").
        const strength = abvRange(q);
        if (strength && d.alcohol_percentage != null && d.alcohol_percentage >= strength.min && d.alcohol_percentage <= strength.max) return true;
        return [d.name, d.brewery, d.type?.name, d.subtype?.name].some((s) => normalizeString(s ?? "").includes(q)) || (q.length >= 4 && nearMiss(normalizeString(d.name), q));
      }}
      order={(found, q) => (abvRange(q) ? [...found].sort((a, b) => (a.alcohol_percentage ?? 0) - (b.alcohol_percentage ?? 0)) : found)}
      row={(d) => <DrinkRow drink={d} press onClick={() => p.open(d)} />} />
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
  const { view, type: typeParam } = useLocalSearchParams<{ view?: string; type?: string }>();
  // The type filter is in the address, so switching between map and list keeps it.
  const type = typeParam || null;
  const types = useMemo(() => [...new Set(places.map((l: any) => l.type?.name).filter(Boolean) as string[])].sort(), [places]);
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const l of places as any[]) if (l.type?.name) c[l.type.name] = (c[l.type.name] ?? 0) + 1; return c; }, [places]);
  const go = (params: { view?: string; type?: string | null }) => {
    const next: Record<string, string> = { tab: "locations" };
    const v = "view" in params ? params.view : view;
    const ty = "type" in params ? params.type : type;
    if (v) next.view = v;
    if (ty) next.type = ty;
    router.replace({ pathname: "/explore", params: next });
  };
  const onType = (ty: string | null) => go({ type: ty });
  const me = coords && (coords as any).accuracy > 0 ? { latitude: Number((coords as any).latitude), longitude: Number((coords as any).longitude) } : null;
  if (!p.query.trim() && view !== "list") {
    if (isPending) return <SkeletonList rows={4} />;
    if (error) return <ErrorNotice error={error} />;
    return <ExploreMap places={places} me={me} type={type} onType={onType} onList={() => go({ view: "list" })} />;
  }
  const rank = near ? (list: any[]) => [...list].sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity)) : undefined;
  return (
    <>
    {!p.query.trim() ? <PlaceChips types={types} counts={counts} type={type} onType={onType} switchTo="map" onSwitch={() => go({ view: undefined })} /> : null}
    <Pane {...p} recent={p.recent.filter(real)} all={!p.query.trim() && type ? places.filter((l: any) => l.type?.name === type) : places} isPending={isPending} error={error} newHref="/locations/new" rank={rank}
      recentTitle={getString("explore.recent_locations")} suggestedTitle={near ? t("Near you") : t("All places")}
      matches={(l, q) => [l.name, l.address, l.type?.name].some((s) => normalizeString(s ?? "").includes(q))}
      row={(l) => <LocationRow location={l} press onClick={() => p.open(l)} />} />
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
