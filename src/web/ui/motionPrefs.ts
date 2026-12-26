/** Motion helpers that aren't components (kept out of motion.tsx so Fast Refresh can hot-swap it). */
import { useEffect, useState } from "react";

export const reducedMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** False on the first paint, true right after: lets a CSS transition run from the empty state. */
export function useMounted() {
  const [on, setOn] = useState(false);
  useEffect(() => { const f = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true))); return () => cancelAnimationFrame(f); }, []);
  return on;
}
