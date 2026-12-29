import { FACES, TEETH, TONGUE } from "./faces";

/** How someone felt, as a face (WELLBEING_STATES id). Its line is the text colour, the circle behind it `--skin`. */
export default function Face({ id, size = "1em" }: { id: number; size?: number | string }) {
  return (
    <svg className={`face face--${id}`} viewBox="0 0 86.35 86.35" width={size} height={size} fill="currentColor" overflow={id === 6 ? "visible" : undefined} aria-hidden="true">
      <circle className="face-skin" cx="43.17" cy="43.17" r="40" />
      {id === 1 && <path className="face-teeth" d={TEETH} />}
      {id !== 6 && <circle cx="43.17" cy="43.17" r="40.2" fill="none" stroke="currentColor" strokeWidth="4.6" />}
      {id === 6 && <path fill="#c4233f" d={TONGUE} />}
      <path d={FACES[id]} />
    </svg>
  );
}
