/** Icons: Font Awesome 6 (its CSS is on the page) and the app's own IcoMoon glyphs. */
import type { CSSProperties } from "react";

const ICOMOON: Record<string, number> = {
  "person-crawling": 59648, "person-dancing": 59649, "person-dead": 59650, "person-walking": 59651,
  tombstone: 59652, "beer-glass-full": 59653, "beer-glass": 59654, "bottle-full": 59655, bottle: 59656,
  "glass-full": 59658, glass: 59659, keg: 59660, "wine-glass-full": 59661, "wine-glass": 59662,
};

type Props = { name: string; size?: number; color?: string; style?: CSSProperties; className?: string; label?: string; regular?: boolean; brand?: boolean };

/** <Icon name="search" /> for Font Awesome; IcoMoon names (beer-glass…) use the app font. */
export default function Icon({ name, size, color, style, className = "", label, regular, brand }: Props) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  const css: CSSProperties = { fontSize: size, color, ...style };
  const code = ICOMOON[name];
  if (code) return <i className={`ico ${className}`} style={css} {...a11y}>{String.fromCharCode(code)}</i>;
  const weight = brand ? "brands" : regular ? "regular" : "solid";
  return <i className={`fa-${weight} fa-${name} ${className}`} style={css} {...a11y} />;
}
