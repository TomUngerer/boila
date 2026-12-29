/** What a long list does as it's scrolled (Explore). */
import { useEffect, useRef, useState } from "react";
import { rowsShown, saveRows } from "../carry";

const STEP = 40;
/** The next rows are drawn this far before the end is on screen, so there's nothing to wait for. */
const AHEAD = "900px";

/**
 * How many of `total` rows to draw: more each time the end comes near (`end` goes on an element after the last one).
 * `key` names the list; its count is kept in the tab, so coming back finds the list as long as it was left.
 */
export function useMoreRows(key: string, total: number) {
  const [at, setAt] = useState({ key, n: rowsShown(key) });
  const n = Math.max(STEP, at.key === key ? at.n : rowsShown(key));
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!end.current || n >= total) return;
    // A new one for each batch: it reports at once, so a tall screen goes on filling until it's full.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      saveRows(key, n + STEP);
      setAt({ key, n: n + STEP });
    }, { rootMargin: AHEAD });
    io.observe(end.current);
    return () => io.disconnect();
  }, [key, n, total]);
  return { n, end, more: n < total };
}

/** Marks the screen `data-away` while it's scrolled down, until it's scrolled back up a little: its tabs make room. */
export function useAwayOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    let from = scrollY; // where the current direction began
    let last = from;
    const onScroll = () => {
      const limit = document.documentElement.scrollHeight - innerHeight;
      const y = Math.max(0, Math.min(scrollY, limit)); // an iPhone bounces past both ends
      if ((y - last) * (last - from) < 0) from = last;
      last = y;
      if (y < 80) ref.current?.removeAttribute("data-away");
      else if (Math.abs(y - from) > 12) ref.current?.toggleAttribute("data-away", y > from);
    };
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, []);
  return ref;
}
