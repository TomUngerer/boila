import { useEffect, useRef } from "react";
import { haptic } from "./haptics";
import { t } from "./i18n";
import { CountUp } from "./motion";
import { reducedMotion } from "./motionPrefs";

/** Filter chips: All, then one per kind (of drink, of place), each with how many; one with none here is dim. `types`: [value, label]. */
export default function TypeChips({ types, value, onChange, counts }: { types: [string, string][]; value: string | null; onChange: (type: string | null) => void; counts?: Record<string, number> }) {
  // The row slides to the picked one: at once on arriving, smoothly after a tap.
  const sep = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useEffect(() => {
    const row = sep.current?.parentElement;
    const chip = row?.querySelector<HTMLElement>('[data-type][aria-pressed="true"]');
    if (!row || !chip) return;
    const r = row.getBoundingClientRect(), c = chip.getBoundingClientRect();
    // The row alone, not scrollIntoView: that would move the page too.
    if (value || placed.current) row.scrollTo({ left: row.scrollLeft + c.left - r.left - (r.width - c.width) / 2, behavior: placed.current && !reducedMotion() ? "smooth" : "instant" });
    placed.current = true;
  }, [value, types.length]);
  if (types.length < 2 && !value) return null;
  const n = (x: number) => <span className="map-chip-n"><CountUp value={x} ms={350} /></span>;
  return (
    <>
      {/* Your marks | kinds: only drawn after a mark. */}
      <span ref={sep} className="map-chip-sep" aria-hidden="true" />
      <button type="button" className="map-chip" data-type="" aria-pressed={!value} onClick={() => { haptic("tick"); onChange(null); }}>{t("All")}{counts ? n(Object.values(counts).reduce((a, b) => a + b, 0)) : null}</button>
      {types.map(([v, label]) => (
        <button key={v} type="button" className="map-chip" data-type={v} aria-pressed={value === v} disabled={!!counts && !counts[v] && value !== v} onClick={() => { haptic("tick"); onChange(value === v ? null : v); }}>{label}{counts ? n(counts[v] ?? 0) : null}</button>
      ))}
    </>
  );
}
