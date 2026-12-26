import { currentLang } from "./i18n";
/** Small motion helpers. All of them stand still when the visitor asks for reduced motion. */
import { useEffect, useRef, useState } from "react";

export const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A number that counts from its last value to `value` (ease-out, 700ms). Keeps the target's decimals. */
/**
 * A number that counts to its new value when it changes. With `fromZero` it
 * also counts up on first show (for a reveal); otherwise it starts at its value,
 * so nothing flashes a wrong total when a screen opens.
 */
const fmtNum = (n: number, d: number) => n.toLocaleString(currentLang() === "fr" ? "fr-FR" : "en-GB", { minimumFractionDigits: d, maximumFractionDigits: d });

export function CountUp({ value, ms = 700, pop, fromZero }: { value: number; ms?: number; pop?: boolean; fromZero?: boolean }) {
  const decimals = Math.min((String(value).split(".")[1] ?? "").length, 2);
  const [shown, setShown] = useState(reducedMotion() || !fromZero ? value : 0);
  const from = useRef(shown);
  // With `pop`, a change after the first render also gives the number a little bounce.
  const [bump, setBump] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (!fromZero) return;
    } else if (pop) setBump((n) => n + 1);
    if (reducedMotion()) { setShown(value); from.current = value; return; }
    const start = performance.now();
    const a = from.current;
    let frame = requestAnimationFrame(function tick(t) {
      const k = Math.min((t - start) / ms, 1);
      const v = a + (value - a) * (1 - Math.pow(1 - k, 3));
      setShown(v);
      from.current = v;
      if (k < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span className="tabular count" key={bump} data-pop={bump ? "" : undefined}>{fmtNum(shown, decimals)}</span>;
}

/** False on the first paint, true right after: lets a CSS transition run from the empty state. */
export function useMounted() {
  const [on, setOn] = useState(false);
  useEffect(() => { const f = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true))); return () => cancelAnimationFrame(f); }, []);
  return on;
}
