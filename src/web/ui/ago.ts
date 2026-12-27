import { currentLang } from "./i18n";

/** "2h ago", "il y a 2 h": short enough to sit next to a name on a card or a row. */
export function ago(at: string | number) {
  const french = currentLang() === "fr";
  const mins = Math.max(0, Math.round((Date.now() - new Date(at).getTime()) / 60000));
  const say = new Intl.RelativeTimeFormat(french ? "fr" : "en", { style: french ? "short" : "narrow" });
  if (mins < 1) return new Intl.RelativeTimeFormat(french ? "fr" : "en", { numeric: "auto" }).format(0, "second");
  if (mins < 60) return say.format(-mins, "minute");
  if (mins < 24 * 60) return say.format(-Math.round(mins / 60), "hour");
  const days = Math.round(mins / 1440);
  return days < 30 ? say.format(-days, "day") : days < 365 ? say.format(-Math.round(days / 30), "month") : say.format(-Math.round(days / 365), "year");
}
