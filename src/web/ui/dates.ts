import { addDays, format, isSameDay } from "date-fns";

/** Value for <input type="datetime-local"> in local time. */
export const toLocalInput = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm");
export const fromLocalInput = (s: string) => (s ? new Date(s) : new Date());

const HOUR = 3600_000;

/**
 * The day of a drink when only its time is picked. 00:30 on a visit started at 22:00 is after
 * midnight; 19:30 on one started at 20:00 is just before it, so of the times already past the
 * likeliest wins: after the start, unless before it is less than half as far.
 * Before the start means the same day, or a few hours earlier when it started after midnight.
 * Null when that time hasn't come yet.
 */
export function timeOnVisit(start: Date, time: string, now = new Date()): Date | null {
  const day = fromLocalInput(`${toLocalInput(start).slice(0, 10)}T${time}`);
  const from = fromLocalInput(toLocalInput(start)); // to the minute, like the time picked
  const far = (at: Date) => (at >= from ? +at - +from : 2 * (+from - +at));
  const past = [addDays(day, -1), day, addDays(day, 1)].filter((at) => at <= now && (at >= from || isSameDay(at, from) || +from - +at <= 6 * HOUR));
  return past.sort((a, b) => far(a) - far(b))[0] ?? null;
}
