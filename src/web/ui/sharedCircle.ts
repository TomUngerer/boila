import { useLayoutEffect, useRef } from "react";
import { reducedMotion } from "./motionPrefs";

/**
 * Today's grey circle and a check-in step's big one are the same circle: going from one to the other, it travels and
 * changes size instead of being replaced, while what was drawn in it fades out over what's coming.
 */
type Side = "today" | "step";
type Left = { side: Side; at: number; rect: DOMRect; colour: string; ghost: HTMLElement };
let left: Left | null = null;

const MS = 380;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Longer than this between the two (a slow screen, another page in between): it just appears. */
const FRESH = 700;

/** Put it on the circle itself. `side` says which of the two it is: from step to step, the circles have their own move. */
export function useSharedCircle<T extends HTMLElement>(side: Side) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = left;
    left = null;
    if (from && from.side !== side && performance.now() - from.at < FRESH && !reducedMotion()) travel(from, el);
    return () => {
      const style = getComputedStyle(el);
      const ghost = el.cloneNode(true) as HTMLElement;
      ghost.style.color = style.color;
      left = { side, at: performance.now(), rect: el.getBoundingClientRect(), colour: style.backgroundColor, ghost };
    };
  }, [side]);
  return ref;
}

function travel({ rect: a, colour, ghost }: Left, el: HTMLElement) {
  const b = el.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const timing = { duration: MS, easing: EASE };
  el.animate([
    { transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})`, backgroundColor: colour },
    { transformOrigin: "0 0", transform: "none" },
  ], timing);
  // The step's other circles arrive once it's on its way.
  for (const li of el.closest("ol")?.children ?? []) if (!li.contains(el)) li.animate([{ opacity: 0, transform: "scale(0.6)" }, { opacity: 1, transform: "none" }], { ...timing, delay: 80, fill: "backwards" });

  ghost.removeAttribute("id");
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  Object.assign(ghost.style, { position: "fixed", zIndex: "30", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: "0", background: "none", pointerEvents: "none", transformOrigin: "0 0", transition: "none" });
  document.body.append(ghost);
  ghost.animate([{ transform: "none" }, { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})` }], timing);
  const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out", fill: "forwards" });
  fade.onfinish = fade.oncancel = () => ghost.remove();
}
