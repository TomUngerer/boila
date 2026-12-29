import { reducedMotion } from "./motionPrefs";

type Piece = { pts: [number, number][]; x: number; y: number; vx: number; vy: number; spin: number; at: number };
const CRACK = 170, LIFE = 850, GRAVITY = 1100;
const between = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * The bar from `from` to `to` (0 to 1) cracks, then falls to pieces. Drawn on `canvas`, which starts at the bar's top left
 * corner and reaches below it for them to fall in. Answers how to stop it.
 */
export function crumble(canvas: HTMLCanvasElement, bar: { w: number; h: number }, from: number, to: number, paint: { steps: [face: string, edge: string][]; lip: number }) {
  const ctx = canvas.getContext("2d");
  if (!ctx || reducedMotion() || from <= to) return () => {};
  const W = canvas.clientWidth, H = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const x0 = to * bar.w, x1 = from * bar.w;
  // A grid of uneven corners, each square cut in two: the pieces fit together until they fall.
  const cols = Math.min(18, Math.max(2, Math.round((x1 - x0) / 11))), rows = 2, dx = (x1 - x0) / cols, dy = bar.h / rows;
  const corner = Array.from({ length: cols + 1 }, (_c, c) => Array.from({ length: rows + 1 }, (_r, r): [number, number] => [
    x0 + c * dx + (c && c < cols ? between(-0.35, 0.35) * dx : 0),
    r * dy + (r && r < rows ? between(-0.3, 0.3) * dy : 0),
  ]));
  const pieces: Piece[] = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const [a, b, d, e] = [corner[c][r], corner[c + 1][r], corner[c + 1][r + 1], corner[c][r + 1]];
    for (const tri of Math.random() < 0.5 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]]) {
      const x = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      // From the end inwards, the bottom row a little before the top.
      const at = CRACK + (1 - (c + 0.5) / cols) * 180 + (r ? 0 : 50) + between(0, 60);
      pieces.push({ pts: tri.map(([px, py]) => [px - x, py - y]), x, y, vx: between(-45, 65), vy: between(-70, 10), spin: between(-8, 8), at });
    }
  }
  // The bar as it was, for each piece to be cut from: its colours, and the lip under them.
  const whole = document.createElement("canvas"), art = whole.getContext("2d")!;
  whole.width = Math.ceil(bar.w * dpr);
  whole.height = Math.ceil(bar.h * dpr);
  paint.steps.forEach(([face, edge], i) => {
    const x = (i * whole.width) / paint.steps.length, w = whole.width - x, lip = paint.lip * dpr;
    art.fillStyle = face;
    art.fillRect(x, 0, w, whole.height);
    art.fillStyle = edge;
    art.fillRect(x, whole.height - lip, w, lip);
  });
  const cut = ctx.createPattern(whole, "repeat")!;
  const start = performance.now();
  let frame = requestAnimationFrame(function draw(now) {
    const t = now - start;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    let left = false;
    for (const p of pieces) {
      const s = Math.max(0, t - p.at) / 1000;
      if (s * 1000 > LIFE) continue;
      left = true;
      ctx.save();
      ctx.translate(p.x + p.vx * s, p.y + p.vy * s + (GRAVITY * s * s) / 2);
      ctx.rotate(p.spin * s);
      ctx.globalAlpha = s ? Math.min(1, 2.4 * (1 - (s * 1000) / LIFE)) : 1;
      ctx.beginPath();
      p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      cut.setTransform(new DOMMatrix().translate(-p.x, -p.y).scale(1 / dpr));
      ctx.fillStyle = cut;
      ctx.fill();
      // The cracks, which open before anything moves.
      ctx.strokeStyle = `rgba(20, 20, 20, ${0.75 * Math.min(1, t / CRACK)})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    if (left) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, W, H);
  });
  return () => { cancelAnimationFrame(frame); ctx.clearRect(0, 0, W * dpr, H * dpr); };
}
