/** A still map of one place, for the top of its page. Drag and zoom are off so the page scrolls. */
import { useEffect, useRef } from "react";
import L from "leaflet";
import { MAP_CREDIT } from "./mapCredit";
import { PIN } from "./pin";

const marker = L.divIcon({
  className: "hero-marker",
  html: `<svg viewBox="26 20 48 63" width="30" height="40" aria-hidden="true"><path d="${PIN}"/><circle cx="50" cy="45.6" r="10.8"/></svg>`,
  iconSize: [30, 40],
  iconAnchor: [15, 40],
});

export default function PlaceMap({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, {
      center: [lat, lng], zoom: 16,
      dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, zoomControl: false,
      attributionControl: true,
    });
    map.attributionControl.setPrefix(false).setPosition("bottomleft");
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: MAP_CREDIT }).addTo(map);
    L.marker([lat, lng], { icon: marker, keyboard: false, interactive: false }).addTo(map);
    // The pin sits in the visible part of the hero (the slant cuts its bottom edge).
    map.panBy([0, -10], { animate: false });
    return () => { map.remove(); };
  }, [lat, lng]);
  return <div ref={el} className="hero-map" role="img" aria-label={`Map of ${label}`} />;
}
