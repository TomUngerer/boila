import { useEffect, useRef } from "react";
import useStrings from "@/constants/strings";
import { CLINK } from "./clink";
import { reducedMotion } from "./motionPrefs";
import { lifeLeft, useNight } from "./useNight";

const COLS = 40;
const MAX_SLOPE = 0.55;
/** How quickly the beer swings back level, and how soon it calms down (1: no swinging at all). */
const SWING = 6.5, CALM = 0.55;
/** The head's depth at the start of the night; it thins as the glass empties. */
const FOAM = 84;
/** The head's edges are a soft, uneven wave, this high at most. It's the foam's shape: it moves with the beer, not by itself. */
const WAVE = 6;
/** Where it sits on the beer it's nearly flat. */
const LOWER = 0.25;
const wave = (x: number, shift: number) => WAVE * (0.62 * Math.sin(x / 21 + shift) + 0.38 * Math.sin(x / 12.5 + shift * 2.3));
/** How much of the beer shows. */
const BEER = 0.5;
/** Pastis is cloudy: less of the page shows through. */
const CLOUDY = 0.72;
/** The fizz dies down over this many seconds. Bubbles that reach the head make it grow; after the last one it sinks to FLAT. */
const FIZZ_FOR = 5, FLAT = 0.5, GROW_FOR = 4, SINK_FOR = 4;
/** The pint as it was when Today was last open: coming back to it doesn't pour a new one. */
const pint: { level: number | null; fizz: number; head: number } = { level: null, fizz: 1, head: 0.65 };
/** The first time Today opens, the beer pours in with the glass: up from the bottom in so many seconds. */
let poured = false;
const POUR = 0.7;

type Bubble = { x: number; y: number; r: number; v: number; phase: number };

const between = (a: number, b: number) => a + Math.random() * (b - a);
/** The same colour, gone: fading to "transparent" goes through black and muddies the gold. */
const faded = (rgba: string) => rgba.replace(/[\d.]+\)$/, "0)");
/** Colours by theme: beer from the top down, then the head. */
const LOOK = {
  light: { beer: ["#ffc93c", "#f6a81c", "#dd7f0a"], edge: "rgba(140, 66, 0, 0.38)", glow: "rgba(255, 240, 150, 0.6)", back: "rgba(190, 104, 6, 0.45)", head: "#ffffff", foam: 1, bubble: 0.9 },
  dark: { beer: ["#b06a0c", "#8a4a06", "#4f2502"], edge: "rgba(20, 8, 0, 0.55)", glow: "rgba(255, 176, 60, 0.28)", back: "rgba(40, 18, 0, 0.5)", head: "#ffffff", foam: 0.3, bubble: 0.5 },
};
/** Marseillais: a pastis instead, flat and cloudy, with no head and no bubbles. */
const PASTIS: Record<keyof typeof LOOK, (typeof LOOK)["light"]> = {
  light: { ...LOOK.light, beer: ["#fdf0a4", "#f6e07c", "#ecca55"], edge: "rgba(150, 112, 0, 0.24)", glow: "rgba(255, 253, 220, 0.6)" },
  dark: { ...LOOK.dark, beer: ["#a08a35", "#7d6a26", "#4a3d12"], edge: "rgba(20, 14, 0, 0.5)", glow: "rgba(255, 236, 140, 0.22)" },
};

/**
 * A pint behind Today: up to the top bar at the start of the night, lower with every drink. It stays level as the phone
 * tilts, sloshes, and settles: the head grows while it fizzes, sinks once that stops, and then it's dead still and draws nothing.
 * A drink or a good shake stirs it up again.
 */
export default function BeerBackdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { isMarseillais: pastis } = useStrings();
  const { steps, had, ready } = useNight();
  const life = ready && had !== undefined ? lifeLeft(had, steps) : null;
  const wake = useRef((_knock?: boolean) => {});
  useEffect(() => {
    if (life === null) return;
    const before = pint.level;
    pint.level = life;
    if (before !== null && before !== life) pint.fizz = 1;
    wake.current(before !== null && life < before);
  }, [life]);

  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const calm = reducedMotion();
    // The head is drawn apart and laid on in one go: see-through bubbles would show where they overlap.
    const head = document.createElement("canvas"), foam = head.getContext("2d")!;
    let W = 0, H = 0, full = 0, dpr = 1, frame = 0, last = 0, fedUntil = 0, slope = 0, aim = 0, height = -1;
    let lean = 0, sway = 0; // how far the surface leans now, and how fast that's changing
    let pour = -1; // seconds into the first pour; -1 when there's none
    const bubbles: Bubble[] = [];
    let springs: number[] = [];

    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = el.clientWidth; H = el.clientHeight;
      for (const c of [el, head]) { c.width = W * dpr; c.height = H * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      foam.setTransform(dpr, 0, 0, dpr, 0, 0);
      // A full glass with its head at its highest touches the life bar.
      const bar = el.parentElement?.querySelector(".life-bar")?.getBoundingClientRect();
      full = H - (bar?.height ? bar.bottom + scrollY : 118) - WAVE;
      const spots = Math.max(6, Math.round(W / 40));
      springs = Array.from({ length: spots }, (_, i) => ((i + between(0.2, 0.8)) / spots) * W);
    };
    const goal = () => full * (pint.level ?? 0);
    /** The head shrinks with the last of the beer, to a line of tiny bubbles at the very bottom. */
    const room = () => 0.1 + 0.9 * Math.min(1, Math.max(0, height / full) / 0.7);
    const thick = () => (pastis ? 0 : room() * pint.head);
    /** A head that sinks comes down onto the beer: the beer itself stays where it was. */
    const sunk = () => (pastis ? 0 : FOAM * (room() - thick()));
    /** The surface: one smooth line, bending only a little while it swings. */
    const top = (x: number) => { const u = x / W - 0.5; return H - height - W * (lean * u + 0.01 * sway * Math.sin(2 * Math.PI * u)); };

    /** The beer follows the tilt as one: a little past it, back, and still. */
    const step = (dt: number) => {
      if (pour >= 0) {
        // Fast at first, easing in to its level, as the glass does.
        height = goal() * (1 - (1 - pour / POUR) ** 3);
        if (pour === POUR) pour = -1;
      } else height += (goal() - height) * Math.min(1, dt * 1.6);
      sway += ((slope - lean) * SWING * SWING - 2 * CALM * SWING * sway) * dt;
      lean += sway * dt;
      return pour >= 0 || Math.abs(goal() - height) > 0.5 || Math.abs(sway) > 0.008 || Math.abs(slope - lean) > 0.001;
    };

    const draw = (now: number) => {
      const look = (pastis ? PASTIS : LOOK)[getComputedStyle(el).getPropertyValue("--beer-dark").trim() === "1" ? "dark" : "light"];
      const surface = H - height;
      const body = (lift: number) => {
        ctx.beginPath();
        for (let i = 0; i <= COLS; i++) { const x = (i / COLS) * W; ctx.lineTo(x, at(x) + lift); }
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      };
      ctx.clearRect(0, 0, W, H);
      // Its waves go before it does: under a quarter of a glass, it's a plain band.
      const depth = FOAM * thick(), at = (x: number) => top(x) + sunk(), bump = room() * pint.head * Math.min(1, Math.max(0, height / full - 0.25) / 0.15);

      const g = ctx.createLinearGradient(0, surface, 0, H);
      look.beer.forEach((c, i) => g.addColorStop(i / 2, c));
      body(depth * 0.6);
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
      // The shadow of the head on the beer. Pastis has a paler line along the top instead, where the light catches it.
      if (pastis) {
        ctx.beginPath();
        for (let i = 0; i <= COLS; i++) { const x = (i / COLS) * W; ctx.lineTo(x, at(x)); }
        ctx.strokeStyle = look.glow;
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      const under = ctx.createLinearGradient(0, surface + depth * 0.6, 0, surface + depth * 0.6 + 46);
      under.addColorStop(0, pastis ? faded(look.back) : look.back); under.addColorStop(1, faded(look.back));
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
      ctx.fillStyle = `rgba(0, 0, 0, ${pastis ? CLOUDY : BEER})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";

      if (pastis) return;
      // The head: white right through, between two waves that aren't the same.
      foam.clearRect(0, 0, W, H);
      foam.fillStyle = look.head;
      foam.beginPath();
      for (let x = 0; x < W + 3; x += 3) foam.lineTo(x, at(x) + bump * wave(x, 0.6));
      for (let x = W; x >= 0; x -= 3) foam.lineTo(x, at(x) + depth + bump * LOWER * wave(x, 3.9));
      foam.lineTo(0, at(0) + depth + bump * LOWER * wave(0, 3.9));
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
      const real = Math.max(0, (now - last) / 1000) || 0.016, dt = Math.min(0.033, real);
      if (pour >= 0) pour = Math.min(POUR, pour + Math.min(0.1, real)); // by the clock: as quick on a slow phone
      last = now;
      let moving = false;
      for (let k = 0; k < 4; k++) moving = step(dt / 4) || moving; // small steps: the waves stay steady
      pint.fizz *= Math.exp(-dt / FIZZ_FOR);
      if (pint.fizz < 0.04 || pastis) pint.fizz = 0;
      // Bubbles reaching the head feed it. It holds while they're on their way up, and sinks after the last one.
      const fizzing = pint.fizz > 0 || bubbles.length > 0;
      if (now < fedUntil) pint.head += (1 - pint.head) * (1 - Math.exp(-dt / GROW_FOR));
      else if (!fizzing) pint.head += (FLAT - pint.head) * (1 - Math.exp(-dt / SINK_FOR));
      if (pint.fizz) {
        // Strings of small ones from the same few spots, as from scratches in a glass, and the odd bigger one.
        for (const x of springs) if (Math.random() < dt * 5 * pint.fizz) bubbles.push({ x: x + between(-2, 2), y: H + 3, r: between(0.8, 1.7), v: between(48, 66), phase: Math.random() * 7 });
        if (Math.random() < dt * 5 * pint.fizz) bubbles.push({ x: Math.random() * W, y: H + 4, r: between(1.8, 3.2), v: between(70, 100), phase: Math.random() * 7 });
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.y -= b.v * dt;
        b.v += 16 * dt; // faster and a little bigger on the way up
        b.r += 0.1 * dt;
        if (b.y < top(b.x) + sunk() + FOAM * 0.5 * thick()) { bubbles.splice(i, 1); fedUntil = now + 700; }
      }
      draw(now);
      frame = moving || fizzing || (!pastis && pint.head - FLAT > 0.01) ? requestAnimationFrame(tick) : 0;
    };
    wake.current = (knock) => {
      if (pint.level === null) return; // tonight's drinks aren't in yet
      if (height < 0) {
        height = goal();
        // Poured once a page load: it rocks a little as it comes up, then settles.
        if (!poured && !calm) { height = 0; pour = 0; sway += 0.35; }
        poured = true;
      }
      if (calm) { height = goal(); pint.head = FLAT; draw(0); return; }
      // A drink gone: the rest rocks.
      if (knock) sway += 0.5;
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    const tilt = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null) return;
      // Level with the ground: lying flat there's hardly any "down" on the screen, so it barely leans.
      const to = Math.max(-MAX_SLOPE, Math.min(MAX_SLOPE, -a.x / (Math.sign(a.y || 1) * Math.max(Math.abs(a.y), 5))));
      // A phone at rest still trembles by a hair: only a real lean counts, or it would never lie still.
      if (Math.abs(to - aim) > 0.02) aim = to;
      // Shaken well past its own weight.
      const shaken = Math.hypot(a.x, a.y, a.z ?? 0) > 16;
      if (shaken) pint.fizz = Math.min(1, pint.fizz + 0.12);
      const off = aim - slope;
      if (Math.abs(off) < 0.002 && !shaken) return;
      slope += off * 0.25;
      wake.current();
    };
    size();
    wake.current();
    // A tap on the glass: it rocks and fizzes a little.
    const knocked = () => { pint.fizz = Math.min(1, pint.fizz + 0.3); wake.current(true); };
    const resized = () => { size(); wake.current(); };
    addEventListener("resize", resized);
    if (!calm) { addEventListener("devicemotion", tilt); addEventListener(CLINK, knocked); }
    return () => { cancelAnimationFrame(frame); wake.current = () => {}; removeEventListener("resize", resized); removeEventListener("devicemotion", tilt); removeEventListener(CLINK, knocked); };
  }, [pastis]);
  return <canvas className="beer-backdrop" ref={canvas} aria-hidden="true" />;
}
