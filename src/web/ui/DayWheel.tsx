/**
 * The calendar's day strip as a wheel: drag or swipe it sideways, flick to
 * spin a few days, and it settles on the day in the middle. Buttons and taps
 * roll it too. Days after today can't be reached.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { addDays, differenceInCalendarDays, format, isToday, startOfDay, type Locale } from "date-fns";
import { haptic } from "./haptics";
import { reducedMotion } from "./motionPrefs";
import { t } from "./i18n";

const SPAN = 9; // days drawn on each side of the selected one (7 visible on phones, up to 15 on wide screens)
const GAP = 4;

/** `logged`: days (yyyy-MM-dd) with a check-in, marked with a dot. */
export default function DayWheel({ date, onChange, locale, logged }: { date: Date; onChange: (d: Date) => void; locale?: Locale; logged?: Set<string> }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [offset, setOffset] = useState(0); // px; negative = moved toward later days
  const off = useRef(0);
  const anim = useRef(0);
  const drag = useRef<{ x: number; start: number; t: number; v: number; moved: boolean; id: number } | null>(null);
  const shown = useRef(date);
  const justDragged = useRef(false);
  // Phones show a week; wider windows show more days, keeping cells about phone-sized.
  const visible = width >= 900 ? 15 : width >= 620 ? 11 : 7;
  const side = (visible - 1) / 2;
  const step = width ? (width + GAP) / visible : 0;
  const cellW = step - GAP;
  const today = startOfDay(new Date());
  const ahead = differenceInCalendarDays(today, date); // days we may still move forward

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // A tick for every day that crosses the centre while the user turns the wheel.
  const userTurn = useRef(false);
  const lastCentre = useRef(0);
  const set = (v: number) => {
    off.current = v;
    setOffset(v);
    if (!step) return;
    const c = Math.round(-v / step);
    if (c !== lastCentre.current) { lastCentre.current = c; if (userTurn.current) haptic(); }
  };

  /** Ease the strip to `target` px, then call `done`. */
  const animate = (target: number, done?: () => void) => {
    cancelAnimationFrame(anim.current);
    const from = off.current;
    if (reducedMotion() || Math.abs(target - from) < 0.5) { set(target); done?.(); return; }
    const ms = Math.min(420, 180 + Math.abs(target - from) * 0.6);
    const t0 = performance.now();
    anim.current = requestAnimationFrame(function tick(now) {
      const k = Math.min((now - t0) / ms, 1);
      set(from + (target - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) anim.current = requestAnimationFrame(tick);
      else done?.();
    });
  };

  // The date changed from outside (buttons, keys, a tap): start from where the old day sat and roll to centre.
  useEffect(() => {
    const n = differenceInCalendarDays(date, shown.current);
    shown.current = date;
    if (!n || !step) return;
    const cells = Math.max(-SPAN, Math.min(SPAN, n));
    userTurn.current = false;
    off.current += cells * step;
    lastCentre.current = Math.round(-off.current / step);
    setOffset(off.current);
    animate(0);
  }, [date]);

  /** Land on the day nearest the centre (never past today). */
  const settle = (extra = 0) => {
    if (!step) return;
    let n = Math.round((-off.current - extra) / step);
    n = Math.max(-SPAN, Math.min(n, ahead));
    animate(-n * step, () => {
      userTurn.current = false;
      if (n) { shown.current = addDays(date, n); lastCentre.current = 0; off.current = 0; setOffset(0); onChange(addDays(date, n)); }
    });
  };

  // Rubber band past today.
  const limit = (v: number) => {
    const min = -ahead * step;
    return v < min ? min + (v - min) * 0.3 : v;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    cancelAnimationFrame(anim.current);
    userTurn.current = true;
    drag.current = { x: e.clientX, start: off.current, t: performance.now(), v: 0, moved: false, id: e.pointerId };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 6) return;
    if (!d.moved) { d.moved = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); }
    const now = performance.now();
    const next = limit(d.start + dx);
    d.v = (next - off.current) / Math.max(now - d.t, 1);
    d.t = now;
    set(next);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    e.preventDefault();
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 0);
    // A flick carries on for a few days: momentum ~ velocity × 220ms.
    settle(Math.max(-4 * step, Math.min(4 * step, d.v * 220)));
  };

  // Trackpads: sideways scrolling turns the wheel too.
  const wheelIdle = useRef(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      cancelAnimationFrame(anim.current);
      userTurn.current = true;
      set(limit(off.current - e.deltaX));
      clearTimeout(wheelIdle.current);
      wheelIdle.current = window.setTimeout(() => settle(), 120);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  const centre = step ? Math.round(-offset / step) : 0;
  const cells = [];
  for (let i = -SPAN; i <= SPAN; i++) {
    const d = addDays(date, i);
    const x = i * step + offset; // from the centre
    const dist = step ? x / step : 0;
    const a = Math.min(Math.abs(dist), 4.5);
    const future = i > ahead;
    const active = i === centre;
    cells.push(
      <li key={d.toDateString()} style={{
        width: cellW,
        transform: `translateX(${width / 2 - cellW / 2 + x}px) perspective(400px) rotateY(${Math.max(-4.5, Math.min(4.5, dist)) * -4}deg) scale(${1 - a * 0.02})`,
        opacity: 1 - Math.max(0, a - side) * 0.6,
      }}>
        <button type="button" className="day" aria-current={active ? "date" : undefined} data-today={isToday(d) || undefined} data-logged={logged?.has(format(d, "yyyy-MM-dd")) || undefined} disabled={future}
          tabIndex={Math.abs(i) <= side ? 0 : -1}
          onClick={(e) => { if (justDragged.current) { e.preventDefault(); return; } if (i) onChange(d); else e.currentTarget.blur(); }}
          aria-label={format(d, "EEEE d MMMM", { locale }) + (logged?.has(format(d, "yyyy-MM-dd")) ? ", " + t("visits logged") : "")}>
          <span className="day-name">{format(d, "EEE", { locale }).replace(".", "")}</span>
          <span className="day-num">{format(d, "d")}</span>
        </button>
      </li>,
    );
  }

  return (
    <div className="wheel" ref={box} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      role="group" aria-label={t("Days. Swipe sideways to change day.")}>
      <ol className="wheel-track">{width ? cells : null}</ol>
    </div>
  );
}
