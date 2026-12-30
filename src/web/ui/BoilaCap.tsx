import { LETTERS } from "./letters";

/** The special one, with our name on it: an editor's (convex/edits.ts). Worth no points. Only a picture: say it in words nearby. */
export default function BoilaCap({ size = 48, turn = 0 }: { size?: number; turn?: number }) {
  return (
    <span className="cap cap--boila" aria-hidden="true" style={{ width: size, height: size * 0.958, transform: turn ? `rotate(${turn}deg)` : undefined }}>
      <img src="/assets/images/cap-orange.svg" alt="" draggable={false} />
      <svg viewBox="0 0 100 95.82">
        {/* Lies flat on the cap, like what's printed on the others (Cap.tsx). */}
        <g transform="translate(43 40) rotate(-36) scale(1 .8) rotate(22) scale(.328) translate(-90.6 -44.5)" fill="#222222">{LETTERS.map((d) => <path key={d} d={d} />)}</g>
      </svg>
    </span>
  );
}
