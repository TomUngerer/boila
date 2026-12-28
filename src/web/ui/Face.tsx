import { FACES, TEETH } from "./faces";

/** How someone felt, as a face (WELLBEING_STATES id). The disc is the text colour; `--skin` shows through its eyes and mouth. */
export default function Face({ id, size = "1em" }: { id: number; size?: number | string }) {
  return (
    <svg className={`face face--${id}`} viewBox="0 0 86.35 86.35" width={size} height={size} fill="currentColor" aria-hidden="true">
      <circle className="face-skin" cx="43.17" cy="43.17" r="40" />
      {id === 1 && <polygon className="face-teeth" points={TEETH} />}
      <path d={FACES[id]} />
    </svg>
  );
}
