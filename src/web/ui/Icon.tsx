/** Icons: Font Awesome 6 (its CSS is on the page), the app's own IcoMoon glyphs, and a few drawings. */
import type { CSSProperties } from "react";

const ICOMOON: Record<string, number> = {
  "person-crawling": 59648, "person-dancing": 59649, "person-dead": 59650, "person-walking": 59651,
  tombstone: 59652, "beer-glass-full": 59653, "beer-glass": 59654, "bottle-full": 59655, bottle: 59656,
  "glass-full": 59658, glass: 59659, keg: 59660, "wine-glass-full": 59661, "wine-glass": 59662,
};

/** The app's own drawings that aren't in the font: width, height, shape, and any room above it (a wide one, to sit level with the others). */
const DRAWN: Record<string, [number, number, string, number?]> = {
  // The last part is the liquid, drawn the same way round as the glass so they add up.
  cocktail: [73.16, 86.49, "M43.77,40.23L72.69,4.19c1.22-1.77-.05-4.19-2.21-4.19H2.69C.53,0-.74,2.42.48,4.19l28.92,36.04c1.55,1.94,2.47,4.3,2.65,6.77.57,7.85.27,20.75-2.23,25.41-4.51,8.39-14.46,4.72-16.65,8.18-.9,1.43-.76,2.99.06,4.13.44.6,1.07,1.09,1.84,1.38h.02c.11.05.32.12.55.18.47.14.96.21,1.45.21h38.99c.49,0,.98-.07,1.45-.21.23-.06.44-.13.55-.18h.02c.77-.28,1.4-.78,1.84-1.38.82-1.14.96-2.7.06-4.13-2.18-3.46-12.13.21-16.65-8.18-2.5-4.66-2.8-17.56-2.23-25.41C41.3,44.53,42.22,42.17,43.77,40.23ZM31.79,33.12L11.03,7.54c-.49-.6-.07-1.52.7-1.52h49.71c.77,0,1.19.92.7,1.52l-20.76,25.58C38.91,36.16,34.26,36.16,31.79,33.12ZM58 15H15L36.6 42Z"],
  "coffee-cup": [75.14, 68, "M61.7,9.9q-1.42.01-2.75.32c-.39.08-.78-.15-.85-.54-.41-2.08-.82-4.19-1.36-6.09-.27-.97-.28-1.98-.42-2.98-.05-.36-.34-.61-.68-.61H3.74c-.34,0-.62.24-.68.58C1.7,8.51-.66,16.19.18,24.33c.71,6.96,3.99,13.97,8.86,19.28.74.81.34,2.11-.72,2.42-.9.27-1.62.68-2.04,1.35-.9,1.43-.76,2.99.06,4.13.44.6,1.07,1.09,1.84,1.38h.02c.11.05.32.12.55.18.47.14.96.21,1.45.21h38.99c.49,0,.98-.07,1.45-.21.23-.06.44-.13.55-.18h.02c.77-.28,1.4-.78,1.84-1.38.82-1.14.96-2.7.06-4.13-.44-.67-1.15-1.08-2.06-1.35-1.05-.31-1.44-1.61-.7-2.42,1.47-1.6,2.79-3.36,3.95-5.22q.78-1.28,1.46-2.62c.17-.33.56-.46.9-.31,1.58.67,3.33,1.04,5.17,1.04,8.05,0,14.44-7.15,13.14-15.45C73.96,14.61,68.22,9.84,61.7,9.9ZM52.86,23.99c-.2,1.92-.67,3.84-1.38,5.7-.15.4-.31.8-.49,1.2-.62,1.42-1.37,2.8-2.25,4.11-1.35,2.04-3,3.9-4.86,5.46-1.45,1.21-3.29,1.84-5.18,1.84h-18.03c-1.92,0-3.78-.66-5.24-1.89-4.91-4.15-8.27-10.31-8.92-16.42-.21-1.88-.17-3.73,0-5.56.37-3.83,1.36-7.6,2.09-11.43.14-.76.89-1.39,1.67-1.39h38.83c.78,0,1.52.63,1.67,1.39q.27,1.41.57,2.82c.3,1.41.6,2.81.86,4.22.12.63.23,1.27.33,1.91.13.82.24,1.65.32,2.48C53.03,20.26,53.07,22.1,52.86,23.99ZM64.23,31.12c-2.05.6-4.08.39-5.78-.38-.31-.14-.45-.49-.35-.82.54-1.84.92-3.72,1.11-5.59.29-2.83.19-5.6-.12-8.34-.03-.33.16-.65.48-.75.72-.2,1.48-.31,2.27-.31,4.98,0,8.94,4.43,8.16,9.58C69.52,27.61,67.24,30.24,64.23,31.12ZM4 18C4 28 9 38 17 44H42C50 38 55 28 55 18Z", 7.4],
};

type Props = { name: string; size?: number; color?: string; style?: CSSProperties; className?: string; label?: string; regular?: boolean; brand?: boolean };

/** <Icon name="search" /> for Font Awesome; IcoMoon names (beer-glass…) use the app font. */
export default function Icon({ name, size, color, style, className = "", label, regular, brand }: Props) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  const css: CSSProperties = { fontSize: size, color, ...style };
  const drawn = DRAWN[name];
  if (drawn) return <svg className={className} viewBox={`0 ${-(drawn[3] ?? 0)} ${drawn[0]} ${drawn[1]}`} height="1em" width={`${drawn[0] / drawn[1]}em`} fill="currentColor" style={css} {...a11y}><path d={drawn[2]} /></svg>;
  const code = ICOMOON[name];
  if (code) return <i className={`ico ${className}`} style={css} {...a11y}>{String.fromCharCode(code)}</i>;
  const weight = brand ? "brands" : regular ? "regular" : "solid";
  return <i className={`fa-${weight} fa-${name} ${className}`} style={css} {...a11y} />;
}
