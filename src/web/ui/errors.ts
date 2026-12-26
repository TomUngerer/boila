import { t } from "./i18n";

/**
 * What to tell someone when a call fails. Known cases (no network, signed out,
 * a size out of range, a password that doesn't match) get a sentence that says
 * what to do next, in their language; anything else gets `fallback`. The raw
 * message goes to the console for debugging, never on screen.
 */
export function friendlyError(e: unknown, fallback: string): string {
  const raw = String((e as any)?.data?.message ?? (e as any)?.message ?? e ?? "");
  if (raw) console.warn("[boila]", raw);
  if (typeof navigator !== "undefined" && navigator.onLine === false) return t("No connection. Check your signal and try again.");
  if (/network|fetch|websocket|connection|timed? ?out/i.test(raw)) return t("No connection. Check your signal and try again.");
  if (/not signed in|unauthenticated|sign in/i.test(raw)) return t("You've been signed out. Sign in again to carry on.");
  if (/size|\bml\b/i.test(raw)) return t("Enter a size between 10 and 3000 ml.");
  if (/password/i.test(raw)) return t("That password doesn't match. Try again.");
  if (/not found|doesn't exist|no longer/i.test(raw)) return t("This was deleted in the meantime. Go back and refresh.");
  return fallback;
}
