/** The logo: its drawing (public/logo.svg) and its word, "BOILÀ", drawn as shapes so no font is needed. */

/** Decorative: name it where it's a link. */
export default function Logo({ size }: { size: number }) {
  return <img src="/logo.svg" alt="" width={size} height={size} className="logo" />;
}

const LETTERS = [
  "M6.94,20.38H0V4.99h6.79c1.15,0,2.11.89,2.11,2.04v4.11c0,1.1-.62,1.68-1.46,1.73.91.09,1.54.93,1.54,2.03v3.49C8.98,19.54,8.09,20.38,6.94,20.38ZM5.86,7.9h-2.84v3.33h2.84V7.9ZM5.93,13.97h-2.83v3.29h2.83V13.97Z",
  "M18.55,20.38h-4.94c-1.15,0-1.97-.84-1.97-1.99V7.03c0-1.15.96-2.04,2.11-2.04h4.66c1.15,0,2.11.89,2.11,2.04v11.36C20.52,19.54,19.7,20.38,18.55,20.38ZM17.47,7.9h-2.78v9.29h2.78V7.9Z",
  "M22.75,20.38V4.99h3.05v15.39H22.75Z",
  "M28.01,20.38V4.99h2.97v12.44h5.21v2.95H28.01Z",
  "M40.56,3.7l-3.1-3.7h2.91l3.09,3.7H40.56ZM43.34,20.38v-5.38h-2.73v5.38h-3.1V7.27c0-1.13,1.01-2.28,2.14-2.28h4.73c1.15,0,2.08,1.13,2.08,2.28v13.11H43.34ZM43.44,7.75h-2.83v4.28h2.83V7.75Z",
];

/** The word alone, in the text colour. `height` is with the accent, but the box is the letters' own: the accent sticks out above, so centring it centres the letters. */
export function Wordmark({ height }: { height: number }) {
  return (
    <svg className="wordmark" viewBox="0 4.99 46.46 15.39" height={(height * 15.39) / 20.38} width={(height * 46.46) / 20.38} fill="currentColor" role="img" aria-label="Boilà">
      {LETTERS.map((d, i) => <path key={i} d={d} style={{ animationDelay: `${i * 0.12}s` }} />)}
    </svg>
  );
}
