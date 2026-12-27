import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent } from "react";
import { reducedMotion } from "./motionPrefs";

const TIMING = { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
/** A tap on a row takes the keyboard away too: its press (ui/usePress.ts) finishes before anything moves under it. */
const AFTER_TAP = 350;
/** Taller than the browser's own bars coming back: that was a keyboard. */
const KEYBOARD = 200;

/**
 * Searching in a check-in step (ui/Step.tsx): as the keyboard comes up, the whole step slides up until the search box is
 * under the header, its question and circles going out behind it; when the keyboard goes, it all comes back down.
 * `list`: the step shows its list, so there is a search box.
 */
export function useSearchSlide(list: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [searching, setSearching] = useState(false);
  const on = list && searching;
  /** Where the body was laid out last, from the top of the page. */
  const top = useRef<number | null>(null);
  const was = useRef({ on, list });
  const ghosts = useRef<HTMLElement[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const above = () => [...(ref.current?.querySelectorAll<HTMLElement>(":scope > .step-title:not([inert]), :scope > nav > .steps") ?? [])];
  const isSearch = (e: FocusEvent) => (e.target as HTMLElement).matches("input[type=search]");

  const onFocus = (e: FocusEvent) => {
    if (!list || !isSearch(e)) return;
    clearTimeout(timer.current);
    if (searching) return;
    // The real ones are about to be hidden: copies of them make the trip.
    ghosts.current = reducedMotion() ? [] : above().map((el) => {
      const r = el.getBoundingClientRect();
      const ghost = el.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("data-pin"); // the pin doesn't grow again on its way out
      ghost.setAttribute("aria-hidden", "true");
      ghost.inert = true;
      // Inline, so the rules that hide the real ones don't reach it.
      Object.assign(ghost.style, { position: "fixed", display: el.matches(".steps") ? "flex" : "block", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", overflow: "visible", clipPath: "none", pointerEvents: "none" });
      return ghost;
    });
    setSearching(true);
  };
  const onBlur = (e: FocusEvent) => {
    if (!isSearch(e)) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSearching(false), AFTER_TAP);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (!list) setSearching(false); }, [list]);

  // Android's back gesture closes the keyboard but leaves the box focused: let go of it, so the next tap opens it again.
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    let least = view.height;
    const check = () => {
      least = Math.min(least, view.height);
      if (view.height > least + KEYBOARD) ref.current?.querySelector<HTMLInputElement>("input[type=search]")?.blur();
    };
    view.addEventListener("resize", check);
    return () => view.removeEventListener("resize", check);
  }, [on]);

  useLayoutEffect(() => {
    const body = ref.current?.querySelector<HTMLElement>(":scope > .step-body");
    if (!body) return;
    const old = top.current;
    const before = was.current;
    const scrolled = scrollY;
    const now = body.offsetTop; // where it's laid out, not where it's drawn while it moves
    top.current = now;
    was.current = { on, list };
    if (before.on === on || old === null) return;
    // Further down the list when the keyboard went: the rows stay where they are.
    // (Braces: scrollTo returns a promise in recent Chrome, and React would take it for a clean-up.)
    if (!on && list && scrolled > 4) { scrollTo(0, scrolled + now - old); return; }
    scrollTo(0, 0);
    const from = old - now - (on ? scrolled : 0);
    if (Math.abs(from) < 1 || reducedMotion()) return;
    const slide = [{ transform: `translateY(${from}px)` }, { transform: "none" }];
    body.animate(slide, TIMING);
    if (!on) return above().forEach((el) => void el.animate(slide, TIMING));
    for (const ghost of ghosts.current) {
      ref.current!.prepend(ghost);
      const go = ghost.animate([{ transform: "none" }, { transform: `translateY(${-from}px)` }], { ...TIMING, fill: "forwards" });
      go.onfinish = go.oncancel = () => ghost.remove();
    }
    ghosts.current = [];
  });
  return { on, props: { ref, onFocus, onBlur } };
}
