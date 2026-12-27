import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "./haptics";
import { reducedMotion } from "./motionPrefs";

/** ms: the least time a press stays down, then the time it takes to spring back (as in `.big`'s transition). */
const DOWN = 90, UP = 120;

/** A tap sinks the button and lets it spring back before acting, so a quick tap that changes screen still shows it. */
function usePress(act: () => void) {
  const [down, setDown] = useState(false);
  const since = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const onClick = () => {
    if (timer.current) return; // a second tap while it springs back
    haptic();
    if (reducedMotion()) return act();
    const held = since.current ? performance.now() - since.current : 0;
    since.current = 0;
    setDown(held < DOWN);
    timer.current = setTimeout(() => {
      setDown(false);
      timer.current = setTimeout(() => { timer.current = undefined; act(); }, UP);
    }, Math.max(0, DOWN - held));
  };
  return { "data-down": down || undefined, onPointerDown: () => { since.current = performance.now(); }, onClick };
}

/** The big buttons of Today and the check-in steps, in the logo's lettering, maybe with a smaller second line. */
export default function BigButton({ children, sub, small, tone = "ink", onClick, disabled, loading, label, className = "" }: {
  children: ReactNode; sub?: string; small?: boolean; tone?: "ink" | "grey" | "tint" | "paper"; onClick: () => void;
  disabled?: boolean; loading?: boolean; label?: string; className?: string;
}) {
  const press = usePress(onClick);
  return (
    <button type="button" className={`big ${className}`} data-small={small || undefined} data-tone={tone} {...press}
      disabled={disabled || loading} aria-busy={loading || undefined} aria-label={label}>
      <span>{loading ? <span className="spinner spinner--sm" aria-hidden="true" /> : null}{children}</span>
      {sub ? <small>{sub}</small> : null}
    </button>
  );
}
