/**
 * Sideways swipe between neighbours (days, periods). The content follows the
 * finger, resists where there is nothing to go to, and past a threshold (or
 * with a flick) it commits: `onPrev` for a swipe right, `onNext` for a swipe left.
 */
import { useRef, useState, type PointerEvent } from "react";
import { haptic } from "./haptics";

export function useSwipe({ onPrev, onNext, canPrev = true, canNext = true }: { onPrev: () => void; onNext: () => void; canPrev?: boolean; canNext?: boolean }) {
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const s = useRef<{ x: number; y: number; t: number; v: number; dx: number; on: boolean; armed: boolean; id: number } | null>(null);
  const dead = useRef(false);

  const resist = (v: number) => {
    if ((v > 0 && !canPrev) || (v < 0 && !canNext)) return v * 0.25;
    return v;
  };

  const handlers = {
    onPointerDown(e: PointerEvent) {
      if (e.button !== 0) return;
      s.current = { x: e.clientX, y: e.clientY, t: performance.now(), v: 0, dx: 0, on: false, armed: false, id: e.pointerId };
    },
    onPointerMove(e: PointerEvent) {
      const g = s.current;
      if (!g || g.id !== e.pointerId) return;
      const x = e.clientX - g.x, y = e.clientY - g.y;
      if (!g.on) {
        if (Math.abs(x) < 8) return;
        if (Math.abs(y) > Math.abs(x)) { s.current = null; return; } // a vertical scroll
        g.on = true;
        setDragging(true);
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
      const now = performance.now();
      const next = resist(x);
      g.v = (next - g.dx) / Math.max(now - g.t, 1);
      g.t = now;
      g.dx = next;
      // A tick when the swipe passes the point where it will go through.
      const armed = Math.abs(next) > 70 && (next > 0 ? canPrev : canNext);
      if (armed !== g.armed) { g.armed = armed; if (armed) haptic(); }
      setDx(next);
    },
    onPointerUp(e: PointerEvent) {
      const g = s.current;
      s.current = null;
      if (!g?.on) return;
      dead.current = true;
      setTimeout(() => (dead.current = false), 0);
      setDragging(false);
      const fling = Math.abs(g.v) > 0.5 && Math.abs(g.dx) > 24;
      const go = Math.abs(g.dx) > 70 || fling;
      if (go && g.dx > 0 && canPrev) { if (!g.armed) haptic(); onPrev(); }
      else if (go && g.dx < 0 && canNext) { if (!g.armed) haptic(); onNext(); }
      else if (Math.abs(g.dx) > 30) haptic("thud"); // bounced off the end
      setDx(0);
      e.preventDefault();
    },
    onPointerCancel() { s.current = null; setDragging(false); setDx(0); },
    onClickCapture(e: React.MouseEvent) { if (dead.current) { e.preventDefault(); e.stopPropagation(); } },
  };
  return { dx, dragging, handlers };
}
