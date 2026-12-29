/**
 * A light haptic tick. Android browsers have navigator.vibrate. iPhones don't
 * let pages vibrate, but Safari (iOS 18+) plays the system tick when a
 * "switch" checkbox toggles, so a hidden one is flipped instead. Elsewhere it
 * does nothing.
 */
let label: HTMLLabelElement | null = null;
let last = 0;

export function haptic(kind: "tick" | "thud" = "tick") {
  const now = performance.now();
  if (kind === "tick" && now - last < 35) return; // don't buzz continuously
  last = now;
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try { if (navigator.vibrate(kind === "thud" ? 14 : 6)) return; } catch { /* not allowed */ }
  }
  if (typeof document === "undefined") return;
  if (!label) {
    label = document.createElement("label");
    label.setAttribute("aria-hidden", "true");
    label.style.cssText = "position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.tabIndex = -1;
    label.appendChild(input);
    document.body.appendChild(label);
  }
  label.click();
}

/** Several knocks at their own times (ms from now), as one rhythm; none stops what's playing. Where a page can't vibrate, one tick. */
export function knocks(beats: { at: number; ms: number }[]) {
  if (typeof navigator === "undefined" || !("vibrate" in navigator)) { if (beats.length) haptic(); return; }
  let now = 0;
  const pattern = [0]; // on, off, on, off…: nothing first, then the wait
  for (const { at, ms } of beats) { pattern.push(Math.max(0, Math.round(at - now)), ms); now = at + ms; }
  try { navigator.vibrate(beats.length ? pattern : 0); } catch { /* not allowed */ }
}

/** Every button, link and box to tick is felt, so none has to ask for it. Only a finger's own taps: iPhones' tick is a click made here. */
export function feelTaps() {
  const tapped = (e: MouseEvent) => {
    if (e.isTrusted && (e.target as Element | null)?.closest?.("button, a[href], summary, [role=button], input[type=checkbox], input[type=radio]")) haptic();
  };
  document.addEventListener("click", tapped, true);
  return () => document.removeEventListener("click", tapped, true);
}
