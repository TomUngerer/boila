/**
 * Searching drinks by strength. Reads a search like "5%", "5", "5.5", "5,5 %",
 * ">6", "6+", "<5", "4-6" or "4–6%" as a range of ABV, or null when it isn't one.
 * A whole number means that whole percent ("5" finds 5% to 5.9%); a decimal means
 * that strength. Numbers over 100 aren't strengths ("1664" is a beer).
 */
export function abvRange(query: string): { min: number; max: number } | null {
  const q = query.replace(/\s+/g, "").replace(/,/g, ".").replace(/%/g, "").replace(/–|—/g, "-").replace(/abv|vol|degres?|°/gi, "");
  const num = (s: string) => (/^\d{1,3}(\.\d+)?$/.test(s) && Number(s) <= 100 ? Number(s) : null);
  const exact = (s: string) => {
    const n = num(s);
    if (n == null) return null;
    return s.includes(".") ? { min: n - 0.05, max: n + 0.05 } : { min: n, max: n + 0.99 };
  };
  let m: RegExpMatchArray | null;
  if ((m = q.match(/^(\d[\d.]*)-(\d[\d.]*)$/))) {
    const a = num(m[1]), b = num(m[2]);
    return a != null && b != null ? { min: Math.min(a, b), max: Math.max(a, b) + (m[2].includes(".") ? 0 : 0.99) } : null;
  }
  if ((m = q.match(/^(>=?|\+)(\d[\d.]*)$/)) || (m = q.match(/^(\d[\d.]*)(\+)$/))) {
    const n = num(m[1].match(/\d/) ? m[1] : m[2]);
    return n != null ? { min: m[0].startsWith(">") && !m[0].startsWith(">=") ? n + 0.01 : n, max: 100 } : null;
  }
  if ((m = q.match(/^(<=?)(\d[\d.]*)$/))) {
    const n = num(m[2]);
    return n != null ? { min: 0, max: m[1] === "<" ? n - 0.01 : n } : null;
  }
  return exact(q);
}
