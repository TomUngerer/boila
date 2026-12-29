import { useEffect, useRef } from "react";
import { reducedMotion } from "./motionPrefs";
import { useNight } from "./useNight";

const COLS = 36, FOAM = 13, MAX_SLOPE = 0.55;
type Bubble = { x: number; y: number; r: number; v: number; phase: number };

/**
 * A pint behind Today: full at the start of the night, lower with every drink. It stays level as the phone tilts, sloshes,
 * and has bubbles for a while after it moves; then it's still and draws nothing.
 */
export default function BeerBackdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { limits, had = 0 } = useNight();
  const life = Math.min(1, Math.max(0, 1 - had / (limits[0]?.units ?? 2)));
  const level = useRef(life);
  const wake = useRef(() => {});
  useEffect(() => { level.current = life; wake.current(); }, [life]);

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const calm = reducedMotion();
    let W = 0, H = 0, frame = 0, last = 0, busyUntil = 0, slope = 0, height = -1;
    const y = new Float32Array(COLS + 1), v = new Float32Array(COLS + 1); // the surface, away from its flat height
    const bubbles: Bubble[] = [];
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = el.clientWidth; H = el.clientHeight;
      el.width = W * dpr; el.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // From a tenth of the screen (the last sip) to a little under half.
    const goal = () => H * (0.08 + 0.38 * level.current);
    const top = (i: number) => H - height + y[i];

    const step = (dt: number) => {
      height += (goal() - height) * Math.min(1, dt * 1.6);
      let moving = Math.abs(goal() - height) > 0.5;
      for (let i = 0; i <= COLS; i++) {
        const flat = -slope * W * (i / COLS - 0.5); // up on screen is less
        const near = (y[Math.max(0, i - 1)] + y[Math.min(COLS, i + 1)]) / 2 - y[i];
        v[i] += ((flat - y[i]) * 34 + near * 420) * dt;
        v[i] *= Math.exp(-1.5 * dt);
      }
      for (let i = 0; i <= COLS; i++) { y[i] += v[i] * dt; if (Math.abs(v[i]) > 1.2) moving = true; }
      return moving;
    };
    const draw = (now: number) => {
      ctx.clearRect(0, 0, W, H);
      const dark = getComputedStyle(el).getPropertyValue("--beer-dark").trim() === "1";
      const line = (down: number) => { ctx.beginPath(); for (let i = 0; i <= COLS; i++) ctx.lineTo((i / COLS) * W, top(i) + down); };
      line(0); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      const g = ctx.createLinearGradient(0, H - height, 0, H);
      g.addColorStop(0, `rgba(245, 172, 86, ${dark ? 0.2 : 0.3})`);
      g.addColorStop(1, `rgba(214, 128, 40, ${dark ? 0.13 : 0.2})`);
      ctx.fillStyle = g; ctx.fill();
      // Foam: a pale band, lumpy on both sides.
      ctx.fillStyle = `rgba(255, 252, 244, ${dark ? 0.16 : 0.75})`;
      ctx.beginPath();
      for (let i = 0; i <= COLS * 2; i++) {
        const c = i / 2, a = Math.floor(c), b = Math.min(COLS, a + 1), at = (top(a) + top(b)) / 2, r = 5 + 3.2 * Math.abs(Math.sin(i * 2.4));
        const x = (c / COLS) * W;
        ctx.moveTo(x + r, at - 1); ctx.arc(x, at - 1, r, 0, 7);
        ctx.moveTo(x + r * 0.8, at + FOAM * 0.5); ctx.arc(x + 3, at + FOAM * 0.5, r * 0.8, 0, 7);
      }
      ctx.fill("nonzero");
      ctx.strokeStyle = `rgba(255, 255, 255, ${dark ? 0.2 : 0.75})`;
      ctx.lineWidth = 1;
      for (const b of bubbles) { ctx.beginPath(); ctx.arc(b.x + Math.sin(now / 300 + b.phase) * 2, b.y, b.r, 0, 7); ctx.stroke(); }
    };
    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let moving = false;
      for (let k = 0; k < 3; k++) moving = step(dt / 3) || moving; // small steps: the waves stay steady
      if (now < busyUntil && bubbles.length < 26 && Math.random() < dt * 9) bubbles.push({ x: Math.random() * W, y: H + 4, r: 1 + Math.random() * 2.4, v: 35 + Math.random() * 45, phase: Math.random() * 7 });
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= b.v * dt;
        if (b.y < top(Math.round(Math.min(1, Math.max(0, b.x / W)) * COLS)) + FOAM) bubbles.splice(i, 1);
      }
      draw(now);
      frame = moving || bubbles.length || now < busyUntil ? requestAnimationFrame(tick) : 0;
    };
    wake.current = () => {
      if (calm) { height = goal(); draw(0); return; }
      busyUntil = performance.now() + 9000;
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    const tilt = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null) return;
      // Level with the ground: lying flat there's hardly any "down" on the screen, so it barely leans.
      const to = Math.max(-MAX_SLOPE, Math.min(MAX_SLOPE, -a.x / (Math.sign(a.y || 1) * Math.max(Math.abs(a.y), 5))));
      const moved = Math.abs(to - slope);
      slope += (to - slope) * 0.25;
      if (moved > 0.03) wake.current();
    };
    size();
    height = goal();
    wake.current();
    const resized = () => { size(); wake.current(); };
    addEventListener("resize", resized);
    if (!calm) addEventListener("devicemotion", tilt);
    return () => { cancelAnimationFrame(frame); wake.current = () => {}; removeEventListener("resize", resized); removeEventListener("devicemotion", tilt); };
  }, []);
  return <canvas className="beer-backdrop" ref={canvas} aria-hidden="true" />;
}
