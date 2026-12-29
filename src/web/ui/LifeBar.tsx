import { useEffect, useRef, useState } from "react";
import { WELLBEING_STATES } from "@/constants/Data";
import { thisDay } from "@/helpers/night";
import { crumble } from "./crumble";
import Face from "./Face";
import { haptic } from "./haptics";
import { nf, t } from "./i18n";
import { reducedMotion } from "./motionPrefs";
import { useNight } from "./useNight";

/** With no rough mornings to go by yet: the most in a day advised in France (Santé publique France), in units of 10 g. */
const ADVISED = 2;

/** The edge under the bar, as on a button. */
const LIP = 4;

/** The five moods' colours and their edges, worst first: the bar breaks from the right, so what's left gets greyer. */
const STEPS: [face: string, edge: string][] = [["#a3a7a9", "#74787a"], ["#b8a894", "#857766"], ["#ccaa80", "#967752"], ["#e1ab6b", "#a7763e"], ["#f5ac56", "#b8752a"]];
const stripes = (n: 0 | 1) => `linear-gradient(90deg, ${STEPS.map((s, i) => `${s[n]} ${i * 20}% ${(i + 1) * 20}%`).join(", ")})`;
const PAINT = { "--faces": stripes(0), "--edges": stripes(1), "--lip": `${LIP}px` } as React.CSSProperties;

/** What the bar last showed, so the drink logged on another screen takes its piece once you're back. */
let shown: { night: number; had: number } | null = null;

/**
 * Your life tonight: full at the amount that has left you groggy before, less a piece for every drink. Never a sign that
 * it's fine to drive or to have more: it only ever says what's gone and what tomorrow could be like.
 * `next`: the units of one more of the last drink.
 */
export default function LifeBar({ next = 0 }: { next?: number }) {
  const { limits, had, ready } = useNight();
  const night = +thisDay();
  const bar = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef(() => {});
  const [seen, setSeen] = useState(() => (shown?.night === night ? shown.had : undefined));
  const full = limits[0]?.units ?? ADVISED;
  const leftAfter = (units: number) => Math.min(1, Math.max(0, 1 - units / full));

  useEffect(() => {
    if (!ready || had === undefined) return;
    const was = seen ?? had;
    // Once the screen has settled: the piece goes where you can see it.
    const id = setTimeout(() => {
      shown = { night, had };
      setSeen(had);
      if (had <= was || !bar.current || !canvas.current || leftAfter(was) <= 0) return;
      stop.current(); // the last piece, if it's still falling
      stop.current = crumble(canvas.current, { w: bar.current.clientWidth, h: bar.current.clientHeight }, leftAfter(was), leftAfter(had), { steps: STEPS, lip: LIP });
      if (!reducedMotion()) bar.current.animate([{ transform: "none" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 200 });
      haptic("thud");
    }, had > was ? 500 : 0);
    return () => clearTimeout(id);
  }, [ready, had, full]);
  useEffect(() => () => stop.current(), []);

  if (!ready || had === undefined) return <div className="life" aria-hidden="true"><div className="life-row"><span className="life-face" /><div className="life-bar" /></div><p>{"\u00a0"}</p></div>;
  const units = seen ?? had;
  const life = leftAfter(units);
  const past = limits.filter((l) => units >= l.units).at(-1);
  const mood = past ? past.state : life <= 0 ? 3 : life > 0.6 ? 1 : 2;
  const left = Math.round((full - units) * 10) / 10;
  const says = limits.length
    ? past ? t("Tomorrow could be rough")
      : units && next && left <= next ? t("One more could be too many")
      : t("%{n} units before a groggy morning", { n: nf(left) })
    : life <= 0 ? t("Past the %{n} units a day advised in France", { n: ADVISED })
      : t("%{n} left of the %{max} units a day advised", { n: nf(left), max: ADVISED });
  return (
    <div className="life" data-over={life <= 0 || undefined}>
      <div className="life-row">
        <span className="life-face"><Face id={mood} size={30} /></span>
        <div className="life-bar" role="meter" aria-label={t("Your life tonight")} aria-valuemin={0} aria-valuemax={full} aria-valuenow={Math.max(0, left)} aria-valuetext={says}>
          <div className="life-room" ref={bar} style={PAINT}>
            <span className="life-fill" data-broken={(life > 0 && life < 1) || undefined} style={{ "--life": `${life * 100}%` } as React.CSSProperties} />
            <canvas className="life-bits" ref={canvas} aria-hidden="true" />
          </div>
        </div>
      </div>
      <p title={past ? t(WELLBEING_STATES.find((s) => s.id === past.state)!.label) : undefined}>{says}</p>
    </div>
  );
}
