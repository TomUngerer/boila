/**
 * Explore → Places as a map: every bar as a pin, filter chips on top, and a
 * swipeable row of cards at the bottom (the latest drink at each place).
 * Swiping the cards moves the map to that place; tapping a pin brings up its card.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "../router";
import Avatar from "./Avatar";
import Icon from "./Icon";
import { currentLang, t } from "./i18n";
import { haptic } from "./haptics";
import type { PlaceActivity } from "@/api/visits";

type Place = { id: number; name: string; latitude?: number | null; longitude?: number | null; address?: string | null; type?: { name?: string } | null; distance?: number };

const PIN = (on: boolean) =>
  L.divIcon({
    className: "map-pin-wrap",
    html: `<span class="map-pin${on ? " is-on" : ""}"><svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 32 12 32s12-11.2 12-20.1C24 5.3 18.6 0 12 0z"/><circle cx="12" cy="12" r="3.6"/></svg></span>`,
    iconSize: [28, 38],
    iconAnchor: [14, 38],
  });
const ME = L.divIcon({ className: "map-me-wrap", html: '<span class="map-me"></span>', iconSize: [18, 18], iconAnchor: [9, 9] });

/** "une pinte" / "un demi": how a bar says the size; anything else in ml. */
function serving(ml: number) {
  const isFr = currentLang() === "fr";
  if (ml === 500) return isFr ? "une pinte" : "a pint";
  if (ml === 250) return isFr ? "un demi" : "a half";
  if (ml === 330) return isFr ? "une bouteille" : "a bottle";
  if (ml === 125) return isFr ? "un galopin" : "a small glass";
  return `${Math.round(ml)}\u00a0ml`;
}
function drank(a: PlaceActivity) {
  const name = a.drink.name + (a.drink.brewery && a.drink.brewery.toLowerCase() !== a.drink.name.toLowerCase() ? ` (${a.drink.brewery})` : "");
  if (currentLang() === "fr") return { verb: "a bu", amount: serving(a.ml), of: /^[aeiouyhéè]/i.test(name) ? "d'" : "de ", name };
  return { verb: "drank", amount: serving(a.ml), of: "of ", name };
}

/**
 * The row over the map (and above the list): the switch to the other view, then All and
 * one chip per place type. The type lives in the page address, so it survives the switch.
 */
export function PlaceChips({ types, type, onType, switchTo, onSwitch, floating, counts }: { counts?: Record<string, number>; types: string[]; type: string | null; onType: (t: string | null) => void; switchTo: "list" | "map"; onSwitch: () => void; floating?: boolean }) {
  return (
    <div className={floating ? "map-chips" : "map-chips map-chips--static"} role="group" aria-label={t("Filter places")}>
      <button type="button" className="map-chip map-chip--switch" onClick={onSwitch}>
        <Icon name={switchTo === "list" ? "list" : "map"} size={14} /> {switchTo === "list" ? t("List") : t("Map")}
      </button>
      {types.length > 1 ? (
        <>
          <button type="button" className="map-chip" aria-pressed={!type} onClick={() => { haptic("tick"); onType(null); }}>{t("All")}{counts ? <span className="map-chip-n">{Object.values(counts).reduce((a, b) => a + b, 0)}</span> : null}</button>
          {types.map((ty) => (
            <button key={ty} type="button" className="map-chip" aria-pressed={type === ty} onClick={() => { haptic("tick"); onType(type === ty ? null : ty); }}>{ty}{counts?.[ty] ? <span className="map-chip-n">{counts[ty]}</span> : null}</button>
          ))}
        </>
      ) : null}
    </div>
  );
}

export default function ExploreMap({ places, activity, me, onList, type, onType }: { places: Place[]; activity: PlaceActivity[]; me: { latitude: number; longitude: number } | null; onList: () => void; type: string | null; onType: (t: string | null) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const mapEl = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const map = useRef<L.Map | null>(null);
  const markers = useRef(new Map<number, L.Marker>());
  const [height, setHeight] = useState(480);
  const [selected, setSelected] = useState<number | null>(null);
  const fromPin = useRef(false);

  const located = useMemo(() => places.filter((p) => p.latitude != null && p.longitude != null), [places]);
  const types = useMemo(() => [...new Set(located.map((p) => p.type?.name).filter(Boolean) as string[])].sort(), [located]);
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const p of located) if (p.type?.name) c[p.type.name] = (c[p.type.name] ?? 0) + 1; return c; }, [located]);
  const shown = useMemo(() => located.filter((p) => !type || p.type?.name === type), [located, type]);
  const lastAt = useMemo(() => new Map(activity.map((a) => [a.location_id, a])), [activity]);
  // Cards: places with something recent first (newest first), then the nearest of the rest.
  const cards = useMemo(() => {
    const withNews = shown.filter((p) => lastAt.has(p.id)).sort((a, b) => +new Date(lastAt.get(b.id)!.timestamp) - +new Date(lastAt.get(a.id)!.timestamp));
    const rest = shown.filter((p) => !lastAt.has(p.id)).sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
    return [...withNews, ...rest];
  }, [shown, lastAt]);

  // Fill the screen down to the search bar (phones) or the bottom.
  useLayoutEffect(() => {
    const fit = () => {
      const el = box.current;
      if (!el) return;
      const bar = window.matchMedia("(min-width: 700px)").matches ? null : el.closest(".explore")?.querySelector(".explore-search");
      const end = bar?.getBoundingClientRect().top || window.innerHeight;
      setHeight(Math.max(360, end - el.getBoundingClientRect().top - window.scrollY));
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, []);
  useEffect(() => { map.current?.invalidateSize(); }, [height]);

  // The map, once.
  useEffect(() => {
    if (!mapEl.current) return;
    const m = L.map(mapEl.current, { zoomControl: false, attributionControl: true, center: [43.2951, 5.3741], zoom: 15 });
    m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; markers.current.clear(); };
  }, []);

  // Pins for the places shown; frame them the first time and when the filter changes.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current.clear();
    for (const p of shown) {
      const mk = L.marker([Number(p.latitude), Number(p.longitude)], { icon: PIN(p.id === selected), title: p.name, keyboard: true, riseOnHover: true }).addTo(m);
      mk.on("click", () => { fromPin.current = true; haptic("tick"); setSelected(p.id); });
      markers.current.set(p.id, mk);
    }
    if (shown.length) {
      const pts = shown.map((p) => [Number(p.latitude), Number(p.longitude)] as [number, number]);
      if (me) pts.push([me.latitude, me.longitude]);
      m.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [40, 80], paddingBottomRight: [40, 150], maxZoom: 16, animate: false });
    }
  }, [shown, me?.latitude, me?.longitude]);

  // You.
  useEffect(() => {
    const m = map.current;
    if (!m || !me) return;
    const mk = L.marker([me.latitude, me.longitude], { icon: ME, interactive: false, keyboard: false }).addTo(m);
    return () => { mk.remove(); };
  }, [me?.latitude, me?.longitude]);

  // The selected pin turns orange and the map follows; a pin tap scrolls its card into view.
  useEffect(() => {
    markers.current.forEach((mk, id) => mk.setIcon(PIN(id === selected)));
    const p = cards.find((c) => c.id === selected);
    if (!p || !map.current) return;
    map.current.panTo([Number(p.latitude), Number(p.longitude)], { animate: true, duration: 0.35 });
    if (fromPin.current) {
      fromPin.current = false;
      strip.current?.querySelector<HTMLElement>(`[data-place="${p.id}"]`)?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [selected]);

  // Whichever card sits in the middle of the strip is the selected place.
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let timer = 0;
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const mid = el.getBoundingClientRect().left + el.clientWidth / 2;
        let bestId: number | null = null;
        let bestD = Infinity;
        el.querySelectorAll<HTMLElement>("[data-place]").forEach((c) => {
          const r = c.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - mid);
          if (d < bestD) { bestD = d; bestId = Number(c.dataset.place); }
        });
        if (bestId != null && bestId !== selected) { haptic("tick"); setSelected(bestId); }
      }, 90);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { el.removeEventListener("scroll", onScroll); clearTimeout(timer); };
  }, [selected, cards]);

  useEffect(() => { if (selected == null && cards[0]) setSelected(cards[0].id); }, [cards]);

  return (
    <div className="explore-map" ref={box} style={{ height }}>
      <div ref={mapEl} className="explore-map-canvas" role="application" aria-label={t("Map of places")} />
      <PlaceChips floating types={types} counts={counts} type={type} onType={(ty) => { onType(ty); setSelected(null); }} switchTo="list" onSwitch={onList} />
      <ul className="map-cards" ref={strip} aria-label={t("Places on the map")}>
        {cards.map((p) => {
          return (
            <li key={p.id} data-place={p.id} className="map-card-li">
              <PlaceCard place={p} activity={lastAt.get(p.id)} on={p.id === selected} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * A place as a card: the latest drink there ("x a bu une pinte de 1664"), or
 * the place itself when nothing's been logged. Used on the Explore map and
 * for nearby places on a place's page.
 */
export function PlaceCard({ place: p, activity: a, on }: { place: Place; activity?: PlaceActivity; on?: boolean }) {
  const s = a ? drank(a) : null;
  const locale = currentLang() === "fr" ? fr : undefined;
  const far = p.distance != null ? (p.distance >= 1000 ? `${(p.distance / 1000).toLocaleString(currentLang() === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 1 })}\u00a0km` : `${Math.round(p.distance)}\u00a0m`) : null;
  return (
    <Link href={`/locations/${p.id}`} className="map-card" data-on={on || undefined}>
      {a?.user ? <Avatar userId={a.user.user_id} size={44} /> : <span className="map-card-icon"><Icon name="location-dot" /></span>}
      <span className="map-card-body">
        {a && s ? (
          <span className="map-card-text"><b>{a.user?.username}</b> {s.verb} <b>{s.amount}</b> {s.of}<b>{s.name}</b></span>
        ) : (
          <span className="map-card-text"><b>{p.name}</b></span>
        )}
        <span className="map-card-meta">
          {a
            ? <>{p.name}{far ? ` · ${far}` : ""} · {formatDistanceToNow(new Date(a.timestamp), { addSuffix: true, locale })}</>
            : <>{p.type?.name ?? t("Bar")}{far ? ` · ${far}` : p.address ? ` · ${p.address}` : ""}</>}
        </span>
      </span>
    </Link>
  );
}
