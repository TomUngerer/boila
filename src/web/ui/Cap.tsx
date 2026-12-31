import type { CapColour, CapFor } from "../../../convex/lib/caps";

/** What's printed on it: a pin, a beer glass, an open menu, a dancer, a door. */
const ART: Record<CapFor, [char: string, font: string]> = {
  place: ["\uf3c5", '900 36px "Font Awesome 7 Free"'],
  drink: [String.fromCharCode(59653), "38px IcoMoon"],
  menu: ["\uf518", '900 34px "Font Awesome 7 Free"'],
  visit: ["\uf52b", '900 34px "Font Awesome 7 Free"'],
  invite: [String.fromCharCode(59649), "44px IcoMoon"],
};

/**
 * A bottle cap, earned by improving places and drinks, bringing someone in, or going somewhere new. Its colour says how much it's worth, like a poker chip.
 * `print`: what it was for, or a number (its worth). `turn`: how it lies, in degrees (a pile). Only a picture: say it in words nearby.
 */
export default function Cap({ colour, print, size = 48, turn = 0 }: { colour: CapColour; print: CapFor | number; size?: number; turn?: number }) {
  const [text, font] = typeof print === "number" ? [String(print), `400 ${print < 10 ? 46 : 40}px var(--font)`] : ART[print];
  return (
    <span className="cap" data-colour={colour} aria-hidden="true" style={{ width: size, height: size * 0.958, transform: turn ? `rotate(${turn}deg)` : undefined }}>
      <img src={`/assets/images/cap-${colour}.svg`} alt="" draggable={false} />
      <svg viewBox="0 0 100 95.82">
        {/* Lies flat on the cap, which is seen from the side. */}
        <g transform="translate(43 40) rotate(-36) scale(1 .8) rotate(22)"><text textAnchor="middle" dominantBaseline="central" transform={print === "drink" ? "scale(-1 1)" : undefined} style={{ font }}>{text}</text></g>
      </svg>
    </span>
  );
}
