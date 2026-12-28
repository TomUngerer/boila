/** Icons: Font Awesome 6 (its CSS is on the page), the app's own IcoMoon glyphs, and a few drawings. */
import type { CSSProperties } from "react";

const ICOMOON: Record<string, number> = {
  "person-crawling": 59648, "person-dancing": 59649, "person-dead": 59650, "person-walking": 59651,
  tombstone: 59652, "beer-glass-full": 59653, "beer-glass": 59654, "bottle-full": 59655, bottle: 59656,
  "glass-full": 59658, glass: 59659, keg: 59660, "wine-glass-full": 59661, "wine-glass": 59662,
};

/** The app's own drawings that aren't in the font: width, height, shape. */
const DRAWN: Record<string, [number, number, string]> = {
  // The last part is the liquid, drawn the same way round as the glass so they add up.
  cocktail: [73.16, 86.49, "M43.77,40.23L72.69,4.19c1.22-1.77-.05-4.19-2.21-4.19H2.69C.53,0-.74,2.42.48,4.19l28.92,36.04c1.55,1.94,2.47,4.3,2.65,6.77.57,7.85.27,20.75-2.23,25.41-4.51,8.39-14.46,4.72-16.65,8.18-.9,1.43-.76,2.99.06,4.13.44.6,1.07,1.09,1.84,1.38h.02c.11.05.32.12.55.18.47.14.96.21,1.45.21h38.99c.49,0,.98-.07,1.45-.21.23-.06.44-.13.55-.18h.02c.77-.28,1.4-.78,1.84-1.38.82-1.14.96-2.7.06-4.13-2.18-3.46-12.13.21-16.65-8.18-2.5-4.66-2.8-17.56-2.23-25.41C41.3,44.53,42.22,42.17,43.77,40.23ZM31.79,33.12L11.03,7.54c-.49-.6-.07-1.52.7-1.52h49.71c.77,0,1.19.92.7,1.52l-20.76,25.58C38.91,36.16,34.26,36.16,31.79,33.12ZM58 15H15L36.6 42Z"],
};

type Props = { name: string; size?: number; color?: string; style?: CSSProperties; className?: string; label?: string; regular?: boolean; brand?: boolean };

/** <Icon name="search" /> for Font Awesome; IcoMoon names (beer-glass…) use the app font. */
export default function Icon({ name, size, color, style, className = "", label, regular, brand }: Props) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  const css: CSSProperties = { fontSize: size, color, ...style };
  const drawn = DRAWN[name];
  if (drawn) return <svg className={className} viewBox={`0 0 ${drawn[0]} ${drawn[1]}`} height="1em" width={`${drawn[0] / drawn[1]}em`} fill="currentColor" style={css} {...a11y}><path d={drawn[2]} /></svg>;
  const code = ICOMOON[name];
  if (code) return <i className={`ico ${className}`} style={css} {...a11y}>{String.fromCharCode(code)}</i>;
  const weight = brand ? "brands" : regular ? "regular" : "solid";
  return <i className={`fa-${weight} fa-${name} ${className}`} style={css} {...a11y} />;
}
