import { FACES, RING } from "./faces";

/** How someone felt, as a face (WELLBEING_STATES id). Its line is the text colour, its skin `--skin`. */
export default function Face({ id, size = "1em" }: { id: number; size?: number | string }) {
  return (
    <svg className="face" viewBox="0 0 86.35 86.35" width={size} height={size} fill="currentColor" aria-hidden="true">
      <circle className="face-skin" cx="43.17" cy="43.17" r="40" />
      <path d={RING} />
      <path d={FACES[id]} />
    </svg>
  );
}
