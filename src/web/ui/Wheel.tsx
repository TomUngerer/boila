import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { haptic } from "./haptics";
import { reducedMotion } from "./motionPrefs";

const ROW = 44; // .wheel-opt's height

/** One column to spin: the option in the middle is the one picked. Swipe, scroll, tap one, or use the arrow keys. */
export default function Wheel({ label, options, value, onChange }: { label: string; options: { value: number; label: string }[]; value: number; onChange: (v: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const at = Math.max(0, options.findIndex((o) => o.value === value));
  // What the column shows in the middle, as it turns.
  const [mid, setMid] = useState(at);
  const midNow = useRef(at);
  const show = (i: number) => { midNow.current = i; setMid(i); };
  // Drawn before its sheet is open, when nothing can scroll yet: it goes to its place once it has a size.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { if (el.clientHeight) el.scrollTop = midNow.current * ROW; });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Changed from outside (a shorter month): turn to it.
  useEffect(() => {
    if (at === midNow.current || !box.current) return;
    show(at);
    box.current.scrollTop = at * ROW;
  }, [at, options.length]);
  const onScroll = () => {
    const i = Math.max(0, Math.min(options.length - 1, Math.round((box.current?.scrollTop ?? 0) / ROW)));
    if (i === midNow.current) return;
    show(i);
    haptic();
    onChange(options[i].value);
  };
  const turn = (i: number) => box.current?.scrollTo({ top: Math.max(0, Math.min(options.length - 1, i)) * ROW, behavior: reducedMotion() ? "auto" : "smooth" });
  const onKey = (e: KeyboardEvent) => {
    const to = { ArrowUp: mid - 1, ArrowDown: mid + 1, PageUp: mid - 5, PageDown: mid + 5, Home: 0, End: options.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    turn(to);
  };
  return (
    <div ref={box} className="wheel-col" role="listbox" tabIndex={0} aria-label={label} aria-activedescendant={`${id}-${mid}`} onScroll={onScroll} onKeyDown={onKey}>
      {options.map((o, i) => <div key={o.value} id={`${id}-${i}`} role="option" className="wheel-opt" aria-selected={i === mid} onClick={() => turn(i)}>{o.label}</div>)}
    </div>
  );
}
