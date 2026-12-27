/**
 * What crosses a page load. Every screen is its own page, so anything a screen leaves for the next one goes through
 * this tab's sessionStorage: what was picked and typed along a flow, which saved copies a change has made out of
 * date, how far back the back arrow can go, where the page was scrolled, and the message on screen.
 * Storage can be blocked: every access is wrapped.
 */
import type { QueryClient } from "@tanstack/react-query";

const FORMS = "boila-forms";
const STALE = "boila-stale";
const NAV = "boila-nav";
const SCROLL = "boila-scroll";
const TOAST = "boila-toast";

function read<T>(key: string, empty: T): T {
  try { return (JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null) ?? empty; } catch { return empty; }
}
function write(key: string, value: unknown) {
  try { value === null ? sessionStorage.removeItem(key) : sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* blocked or full */ }
}

/** Signing out: nothing personal stays in the tab. */
export function clearCarried() {
  for (const k of [FORMS, STALE, TOAST]) write(k, null);
}

// ------------------------------------------------------- picks and drafts

const isForm = (key: readonly unknown[]) => key[0] === "selected" || key[0] === "draft";
/** The forms, check-in steps and pickers. Any other page is outside a flow: what an abandoned one left is dropped there. */
const FLOW = /^\/(search\w+|add-\w+|new-[\w-]+|visits\/\w+|\w+\/(new|edit)|\w+\/[^/]+\/edit|locations\/edit-[\w-]+)$/;

/** Puts back what the flow's earlier pages picked, and keeps what this one picks. Values must survive JSON. */
export function keepForms(client: QueryClient) {
  if (!FLOW.test(location.pathname.replace(/\/+$/, ""))) write(FORMS, null);
  const forms = read<Record<string, { k: readonly unknown[]; v: unknown }>>(FORMS, {});
  for (const { k, v } of Object.values(forms)) client.setQueryData(k, v);
  // The language chosen on a signed-out page holds on the next one, and for the account being made (ui/auth.tsx).
  try {
    const lang = localStorage.getItem("boila-lang");
    if (lang) client.setQueryData(["selected", "language"], lang);
  } catch { /* blocked storage */ }
  client.getQueryCache().subscribe((e) => {
    if (!isForm(e.query.queryKey)) return;
    if (e.type === "removed") delete forms[e.query.queryHash];
    else if (e.query.state.data !== undefined && (e.type === "added" || e.type === "updated")) forms[e.query.queryHash] = { k: e.query.queryKey, v: e.query.state.data };
    else return;
    write(FORMS, forms);
  });
}

// ---------------------------------------------------- out-of-date copies

/** Saved copies a change on an earlier page made wrong (by query hash). */
export const staleCopies = () => new Set(read<string[]>(STALE, []));
export function markStale(hash: string, stale: boolean) {
  const all = staleCopies();
  if (all.has(hash) === stale) return;
  stale ? all.add(hash) : all.delete(hash);
  write(STALE, [...all]);
}

// -------------------------------------------------- back arrow and scroll

/** The next page's place in this tab's history, so its back arrow knows there's somewhere to go. */
export const handOver = (url: string, idx: number) => write(NAV, { url: new URL(url, location.href).href, idx });
export function takeOver(): number {
  const nav = read<{ url: string; idx: number } | null>(NAV, null);
  write(NAV, null);
  return nav?.url === location.href ? nav.idx : 0;
}

type Spot = { path: string; y: number };
/** Going back to a page returns to where it was scrolled: the browser tries before the content is there. */
export function keepScroll(idx: () => number) {
  addEventListener("pagehide", () => write(SCROLL, { ...read<Record<string, Spot>>(SCROLL, {}), [idx()]: { path: location.pathname, y: Math.round(scrollY) } }));
  const type = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
  const spot = read<Record<string, Spot>>(SCROLL, {})[idx()];
  if ((type !== "back_forward" && type !== "reload") || !spot?.y || spot.path !== location.pathname) return;
  const until = performance.now() + 3000;
  let stop = false;
  for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) addEventListener(ev, () => (stop = true), { once: true, passive: true });
  const step = () => {
    if (stop) return;
    const late = performance.now() > until;
    if (late || document.documentElement.scrollHeight - innerHeight >= spot.y) return scrollTo(0, spot.y);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---------------------------------------------------------------- message

export type CarriedToast = { message: string; kind: "info" | "success" | "error" | "drink"; label?: string; ms: number; undoDrink?: string };
export const leaveToast = (toast: CarriedToast) => write(TOAST, toast);
export function takeToast(): CarriedToast | null {
  const toast = read<CarriedToast | null>(TOAST, null);
  if (toast) write(TOAST, null);
  return toast;
}
