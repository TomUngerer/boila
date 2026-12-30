/** The beer behind Today, only on phones: it's made to be tilted. On from the start, in the installed app
 * and in a browser. A switch in Preferences turns it on or off, on this phone, and so do seven quick taps on the glass. */
/** Was "boila-beer" while it was being tried out: choices from then don't count. */
const KEY = "boila-beer-on";
const TAPS = 7;
/** Longer than this between two taps and the count starts again. */
const GAP = 700;
let taps = 0, last = 0;

export const isPhone = () => typeof matchMedia !== "undefined" && matchMedia("(hover: none) and (pointer: coarse) and (max-width: 699px)").matches;

export const beerOn = () => { try { return isPhone() && (localStorage.getItem(KEY) ?? "1") === "1"; } catch { return false; } };

/** One tap on the glass. On the seventh, whether the beer is now on; before that, null. */
export function tapGlass(): boolean | null {
  if (!isPhone()) return null;
  const now = Date.now();
  taps = now - last < GAP ? taps + 1 : 1;
  last = now;
  if (taps < TAPS) return null;
  taps = 0;
  const on = !beerOn();
  saveBeer(on);
  return on;
}

/** From Settings, under Preferences. */
export function saveBeer(on: boolean) { try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* blocked storage: it can't stay */ } }
