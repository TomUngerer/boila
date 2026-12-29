import { useEffect, useRef } from "react";
import { reducedMotion } from "./motionPrefs";
import { lifeLeft, useNight } from "./useNight";

const COLS = 40;
const MAX_SLOPE = 0.55;
/** The head's depth at the start of the night; it thins as the glass empties. */
const FOAM = 46;
/** The biggest bubble of the head. */
const BIG = 18;
/** How much of the beer shows. */
const BEER = 0.5;
/** How long it keeps fizzing after it last moved. */
const FIZZ = 16000;

type Bubble = { x: number; y: number; r: number; v: number; phase: number };
/** One bubble of the head: where along it (0 to 1), how deep in it (0 top, 1 bottom), and its size. */
type Froth = { at: number; deep: number; r: number };

const between = (a: number, b: number) => a + Math.random() * (b - a);
/** The same colour, gone: fading to "transparent" goes through black and muddies the gold. */
const faded = (rgba: string) => rgba.replace(/[\d.]+\)$/, "0)");
/** Colours by theme: beer from the top down, then the head. */
const LOOK = {
  light: { beer: ["#ffc93c", "#f6a81c", "#dd7f0a"], edge: "rgba(140, 66, 0, 0.38)", glow: "rgba(255, 240, 150, 0.6)", back: "rgba(190, 104, 6, 0.45)", head: "#ffffff", foam: 1, bubble: 0.9 },
  dark: { beer: ["#b06a0c", "#8a4a06", "#4f2502"], edge: "rgba(20, 8, 0, 0.55)", glow: "rgba(255, 176, 60, 0.28)", back: "rgba(40, 18, 0, 0.5)", head: "#ffffff", foam: 0.3, bubble: 0.5 },
};

/**
 * A pint behind Today: up to the top bar at the start of the night, lower with every drink. It stays level as the phone
 * tilts, sloshes, and fizzes for a while after it moves; then it's still and draws nothing.
 */
export default function BeerBackdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { steps, had = 0 } = useNight();
  const life = lifeLeft(had, steps);
  const level = useRef(life);
  const wake = useRef((_knock?: boolean) => {});
  useEffect(() => {
    const drank = life < level.current;
    level.current = life;
    wake.current(drank);
  }, [life]);

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const calm = reducedMotion();
    // The head is drawn apart and laid on in one go: see-through bubbles would show where they overlap.
    const head = document.createElement("canvas"), foam = head.getContext("2d")!;
    let W = 0, H = 0, full = 0, dpr = 1, frame = 0, last = 0, busyUntil = 0, slope = 0, height = -1;
    const y = new Float32Array(COLS + 1), v = new Float32Array(COLS + 1); // the surface, away from its flat height
    const bubbles: Bubble[] = [];
    let froth: Froth[] = [], springs: number[] = [];

    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = el.clientWidth; H = el.clientHeight;
      for (const c of [el, head]) { c.width = W * dpr; c.height = H * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      foam.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Full, the top of the head is halfway up the line under the life bar.
      const line = el.parentElement?.querySelector(".life p")?.getBoundingClientRect();
      full = H - (line?.height ? line.top + line.height / 2 + scrollY : 134) - BIG;
      // Four rows of big bubbles, packed tight enough to leave no gaps.
      const n = Math.round(W / 4);
      froth = Array.from({ length: n }, (_, i) => ({ at: (i + Math.random()) / n, deep: Math.min(1, Math.max(0, (i % 4) / 3 + between(-0.12, 0.12))), r: between(BIG / 2, BIG) }));
      const spots = Math.max(6, Math.round(W / 40));
      springs = Array.from({ length: spots }, (_, i) => ((i + between(0.2, 0.8)) / spots) * W);
    };
    const goal = () => full * level.current;
    /** The head shrinks with the last of the beer, to a line of tiny bubbles at the very bottom. */
    const thick = () => 0.1 + 0.9 * Math.min(1, Math.max(0, height / full) / 0.7);
    const top = (x: number) => { const c = Math.min(COLS, Math.max(0, (x / W) * COLS)), i = Math.min(COLS - 1, Math.floor(c)); return H - height + y[i] + (y[i + 1] - y[i]) * (c - i); };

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
      const look = getComputedStyle(el).getPropertyValue("--beer-dark").trim() === "1" ? LOOK.dark : LOOK.light;
      const surface = H - height;
      // A slow swell, dying down with the fizz.
      const swell = calm ? 0 : 2.2 * Math.min(1, Math.max(0, busyUntil - now) / 3000);
      const at = (x: number, shift = 0) => top(x) + swell * (Math.sin(x / 46 + now / 620 + shift) + 0.6 * Math.sin(x / 23 - now / 430 + shift));
      const body = (shift: number, lift: number) => {
        ctx.beginPath();
        for (let i = 0; i <= COLS; i++) { const x = (i / COLS) * W; ctx.lineTo(x, at(x, shift) + lift); }
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      };
      ctx.clearRect(0, 0, W, H);
      // Its bubbles go before it does: under a quarter of a glass, it's a plain band.
      const k = thick(), depth = FOAM * k, bump = k * Math.min(1, Math.max(0, height / full - 0.25) / 0.15);

      const g = ctx.createLinearGradient(0, surface, 0, H);
      look.beer.forEach((c, i) => g.addColorStop(i / 2, c));
      body(0, depth * 0.6);
      ctx.save();
      ctx.clip();
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      // Round, like a glass: darker at the sides, with the light coming through on the left.
      const sides = ctx.createLinearGradient(0, 0, W, 0);
      sides.addColorStop(0, look.edge); sides.addColorStop(0.16, faded(look.edge)); sides.addColorStop(0.84, faded(look.edge)); sides.addColorStop(1, look.edge);
      ctx.fillStyle = sides;
      ctx.fillRect(0, 0, W, H);
      const light = ctx.createRadialGradient(W * 0.3, surface + height * 0.25, 0, W * 0.3, surface + height * 0.25, Math.max(W, height) * 0.62);
      light.addColorStop(0, look.glow); light.addColorStop(1, faded(look.glow));
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, W, H);
      // The shadow of the head on the beer.
      const under = ctx.createLinearGradient(0, surface + depth * 0.6, 0, surface + depth * 0.6 + 46);
      under.addColorStop(0, look.back); under.addColorStop(1, faded(look.back));
      ctx.fillStyle = under;
      ctx.fillRect(0, 0, W, H);
      for (const b of bubbles) {
        const x = b.x + Math.sin(now / 260 + b.phase) * (0.8 + b.r * 0.5);
        ctx.globalAlpha = look.bubble * Math.min(1, (H - b.y) / 30);
        ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
        ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
        ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, 7); ctx.fill(); ctx.stroke();
        if (b.r > 1.6) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.28, 0, 7); ctx.fill(); }
      }
      ctx.restore();

      // Half there, so the page reads through it; the head has its own strength: whole on a pale page, or it would be lost.
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = `rgba(0, 0, 0, ${BEER})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";

      // The head: white right through, its bubbles only showing along the edges.
      foam.clearRect(0, 0, W, H);
      foam.fillStyle = look.head;
      foam.beginPath();
      for (let i = 0; i <= COLS; i++) { const x = (i / COLS) * W; foam.lineTo(x, at(x)); }
      for (let i = COLS; i >= 0; i--) { const x = (i / COLS) * W; foam.lineTo(x, at(x) + depth); }
      foam.fill();
      foam.beginPath();
      if (bump) for (const f of froth) { const x = f.at * W, up = at(x) + f.deep * depth; foam.moveTo(x + f.r * bump, up); foam.arc(x, up, f.r * bump, 0, 7); }
      foam.fill();
      // Cut out of the beer first: seen through, the beer would draw a line across it.
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(head, 0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = look.foam;
      ctx.drawImage(head, 0, 0, W, H);
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      let moving = false;
      for (let k = 0; k < 3; k++) moving = step(dt / 3) || moving; // small steps: the waves stay steady
      if (now < busyUntil) {
        // Strings of small ones from the same few spots, as from scratches in a glass, and the odd bigger one.
        for (const x of springs) if (Math.random() < dt * 4) bubbles.push({ x: x + between(-2, 2), y: H + 3, r: between(0.8, 1.7), v: between(48, 66), phase: Math.random() * 7 });
        if (Math.random() < dt * 4) bubbles.push({ x: Math.random() * W, y: H + 4, r: between(1.8, 3.2), v: between(70, 100), phase: Math.random() * 7 });
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= b.v * dt;
        b.v += 16 * dt; // faster and a little bigger on the way up
        b.r += 0.1 * dt;
        if (b.y < top(b.x) + FOAM * 0.5 * thick()) bubbles.splice(i, 1);
      }
      draw(now);
      frame = moving || bubbles.length || now < busyUntil ? requestAnimationFrame(tick) : 0;
    };
    wake.current = (knock) => {
      if (calm) { height = goal(); draw(0); return; }
      // A drink gone: the rest rocks.
      if (knock) for (let i = 0; i <= COLS; i++) v[i] += 150 * Math.cos((i / COLS) * Math.PI);
      busyUntil = performance.now() + FIZZ;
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
