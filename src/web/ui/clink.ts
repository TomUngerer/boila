import type { MouseEvent, PointerEvent } from "react";
import { haptic, knocks } from "./haptics";
import { reducedMotion } from "./motionPrefs";

/** Said to the beer behind Today (BeerBackdrop), so it rocks too. */
export const CLINK = "boila-clink";
/** Tipped this far at most, in degrees; further along, the finger moves it less and less. */
const TIP = 26;
/** A finger that moved less than this was tapping. */
const SLOP = 6;
/** How hard it lands, swing after swing, in ms of buzz. */
const LANDS = [28, 18, 12, 9, 5];
let wobble: (Animation | undefined)[] = [];
const stop = () => { for (const a of wobble) a?.cancel(); };
let hold: { id: number; x: number; lean: number; tipping: boolean } | null = null;

/** The glass without its shadow, which stays on the ground. */
const rock = (glass: HTMLElement) => glass.querySelector<HTMLElement>(".glass-rock");

/** What's in it, unless it's empty or full to the foam. */
const beer = (glass: HTMLElement) => glass.querySelector<HTMLElement>(".glass-liquid[data-level]");

/** It stands on the corner it leans over: the right one when it leans right. Where they are in its box (BeerAmount.tsx). */
const corner = (lean: number) => (lean > 0 ? "72% 100%" : "28% 100%");

/** Rocks from corner to corner until it stands still. `leans`: the furthest point of each swing, in degrees. */
function settle(glass: HTMLElement, leans: number[], duration: number, tipped = false) {
  dispatchEvent(new Event(CLINK));
  if (reducedMotion()) return haptic();
  stop();
  // Flat on the ground between two swings: that's where it changes corners, unseen. Smaller swings are quicker.
  // Each landing is felt, closer and closer together, as a glass sounds on a table.
  const frames: Keyframe[] = [], beats: { at: number; ms: number }[] = [], times = leans.map((d) => 0.12 + Math.abs(d) / Math.abs(leans[0]));
  let at = 0;
  const all = times.reduce((a, b) => a + b, 0) - (tipped ? times[0] / 2 : 0);
  leans.forEach((d, i) => {
    const o = { transformOrigin: corner(d) }, half = times[i] / 2 / all;
    if (i || !tipped) { frames.push({ ...o, rotate: "0deg", offset: at, easing: "ease-out" }); at += half; }
    frames.push({ ...o, rotate: `${d}deg`, offset: at, easing: "ease-in" });
    at = Math.min(1, at + half);
    frames.push({ ...o, rotate: "0deg", offset: i === leans.length - 1 ? 1 : at });
    beats.push({ at: at * duration, ms: LANDS[i] ?? 5 });
  });
  // The beer turns the other way by as much: level.
  const level = frames.map(({ rotate, offset, easing }) => ({ rotate: `${-parseFloat(String(rotate))}deg`, offset, ...(easing ? { easing } : {}) }));
  wobble = [rock(glass)?.animate(frames, { duration }), beer(glass)?.animate(level as Keyframe[], { duration })];
  knocks(beats);
}

/** The glass on Today, just for fun: a tap makes it wobble, a swipe tips it with the finger. Nothing is logged. `onTap` may take the tap for itself. */
export function rocking(onTap: () => boolean) {
  const end = (e: PointerEvent<HTMLElement>) => {
    if (!hold || hold.id !== e.pointerId || !hold.tipping) return;
    const { lean } = hold, el = rock(e.currentTarget);
    el?.style.removeProperty("rotate");
    beer(e.currentTarget)?.style.removeProperty("rotate");
    settle(e.currentTarget, [1, -0.55, 0.3, -0.14, 0.05].map((k) => k * lean), 925, true);
  };
  return {
    onPointerDown(e: PointerEvent<HTMLElement>) { hold = { id: e.pointerId, x: e.clientX, lean: 0, tipping: false }; },
    onPointerMove(e: PointerEvent<HTMLElement>) {
      if (!hold || hold.id !== e.pointerId || !e.buttons || reducedMotion()) return;
      const by = e.clientX - hold.x;
      if (!hold.tipping) {
        if (Math.abs(by) < SLOP) return;
        hold.tipping = true;
        stop();
        knocks([]);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
      hold.lean = TIP * Math.tanh(by / 80);
      const el = rock(e.currentTarget);
      el?.style.setProperty("transform-origin", corner(hold.lean));
      el?.style.setProperty("rotate", `${hold.lean}deg`);
      beer(e.currentTarget)?.style.setProperty("rotate", `${-hold.lean}deg`);
    },
    onPointerUp: end,
    onPointerCancel: end,
    onClick(e: MouseEvent<HTMLElement>) {
      const swiped = hold?.tipping; // a mouse clicks at the end of one too
      hold = null;
      if (swiped || onTap()) return;
      const box = e.currentTarget.getBoundingClientRect(), to = e.clientX < box.left + box.width / 2 ? 1 : -1; // away from the finger
      settle(e.currentTarget, [9, -5.5, 3, -1.2, 0.4].map((d) => d * to), 745);
    },
  };
}
