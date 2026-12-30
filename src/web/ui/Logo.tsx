/** The logo: its drawing (public/logo.svg) and its word, "BOILÀ", drawn as shapes so no font is needed. */
import { LETTERS } from "./letters";

/** Decorative: name it where it's a link. */
export default function Logo({ size }: { size: number }) {
  return <img src="/logo.svg" alt="" width={size} height={size} className="logo" />;
}

/** The word alone, in the text colour. `height` is with the accent, but the box is the letters' own: the accent sticks out above, so centring it centres the letters. */
export function Wordmark({ height }: { height: number }) {
  return (
    <svg className="wordmark" viewBox="0 19.36 181.16 59.46" height={(height * 59.46) / 78.82} width={(height * 181.16) / 78.82} fill="currentColor" role="img" aria-label="Boilà">
      {LETTERS.map((d, i) => <path key={i} d={d} style={{ animationDelay: `${i * 0.12}s` }} />)}
    </svg>
  );
}
