/** The logo: its drawing (public/logo.svg) and its word, "BOILÀ", drawn as shapes so no font is needed. */

/** Decorative: name it where it's a link. */
export default function Logo({ size }: { size: number }) {
  return <img src="/logo.svg" alt="" width={size} height={size} className="logo" />;
}

const LETTERS = [
  "M26.81,78.82H0V19.36h26.25c4.45,0,8.16,3.43,8.16,7.89v15.86c0,4.27-2.41,6.49-5.65,6.68,3.52.37,5.93,3.62,5.93,7.88v13.45C34.69,75.57,31.26,78.82,26.81,78.82ZM22.63,30.59h-10.94v12.89h10.94V30.59ZM22.91,54.05h-10.94v12.71h10.94V54.05Z",
  "M69.94,78.82h-19.11c-4.45,0-7.6-3.25-7.6-7.7V27.25c0-4.46,3.71-7.89,8.16-7.89h17.99c4.46,0,8.17,3.43,8.17,7.89v43.87C77.55,75.57,74.39,78.82,69.94,78.82ZM65.77,30.59h-10.76v35.89h10.76V30.59Z",
  "M86.1,78.82V19.36h11.78v59.46H86.1Z",
  "M106.41,78.82V19.36h11.5v48.05h20.13v11.41H106.41Z",
  "M158.34,14.29l-11.96-14.29h11.22l11.97,14.29H158.34ZM169.11,78.75v-20.75h-10.58v20.75h-11.97V28.16c0-4.35,3.9-8.8,8.26-8.8h18.27c4.46,0,8.07,4.36,8.07,8.8v50.59H169.11ZM169.48,29.96h-10.95v16.51h10.95V29.96Z",
];

/** The word alone, in the text colour. `height` is with the accent, but the box is the letters' own: the accent sticks out above, so centring it centres the letters. */
export function Wordmark({ height }: { height: number }) {
  return (
    <svg className="wordmark" viewBox="0 19.36 181.16 59.46" height={(height * 59.46) / 78.82} width={(height * 181.16) / 78.82} fill="currentColor" role="img" aria-label="Boilà">
      {LETTERS.map((d, i) => <path key={i} d={d} style={{ animationDelay: `${i * 0.12}s` }} />)}
    </svg>
  );
}
