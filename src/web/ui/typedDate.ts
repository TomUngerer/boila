/** A date typed as numbers, "14/07/1990": the slashes come by themselves. */

/** What the field shows once `typed` is in it, when it showed `was`. */
export function slashed(typed: string, was: string) {
  // The browser's own autofill writes it the other way round.
  const iso = /^(\d{4})-(\d\d)-(\d\d)$/.exec(typed.trim());
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  // "1/7/1990", on a keyboard that has a slash: 01/07/1990.
  const erasing = typed.length < was.length;
  let digits = (erasing ? typed : typed.replace(/(^|\D)(\d)(?=[/.\- ])/g, "$10$2")).replace(/\D/g, "");
  // Erasing a slash takes the number before it too, or it would come straight back.
  if (erasing && was === `${typed}/`) digits = digits.slice(0, -1);
  digits = digits.slice(0, 8);
  const [d, m, y] = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)];
  return d + (d.length === 2 && (m || !erasing) ? "/" : "") + m + (m.length === 2 && (y || !erasing) ? "/" : "") + y;
}

/** "14/07/1990" as "1990-07-14". Nothing for a date that isn't finished or doesn't exist. */
export function toIso(shown: string) {
  const [d, m, y] = shown.split("/");
  if (y?.length !== 4) return "";
  const iso = `${y}-${m}-${d}`, at = new Date(`${iso}T12:00:00Z`);
  return Number(y) >= 1900 && !isNaN(+at) && at.toISOString().slice(0, 10) === iso ? iso : "";
}
