import { useEffect, useRef, useState } from "react";
import { haptic } from "./haptics";
import { reducedMotion } from "./motionPrefs";

/** ms: the least time a press stays down, then the time it takes to spring back (as in the transitions of `.big` and the pickers' rows). */
const DOWN = 90, UP = 120;

/** A tap sinks the button and lets it spring back before acting, so a quick tap that changes screen still shows it. */
export function usePress(act: () => void) {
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
