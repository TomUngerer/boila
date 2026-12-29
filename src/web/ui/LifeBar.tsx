import { useEffect, useRef, useState } from "react";
import { thisDay } from "@/helpers/night";
import { crumble } from "./crumble";
import Face from "./Face";
import { haptic } from "./haptics";
import { nf, t } from "./i18n";
import { reducedMotion } from "./motionPrefs";
import { useNight } from "./useNight";

/** The five moods' colours, worst first: the bar breaks from the right, so what's left gets greyer. */
const STEPS = ["#a3a7a9", "#b8a894", "#ccaa80", "#e1ab6b", "#f5ac56"];
const STRIPES = `linear-gradient(90deg, ${STEPS.map((c, i) => `${c} ${i * 20}% ${(i + 1) * 20}%`).join(", ")})`;

/** Where the WHO starts calling a night heavy drinking (60 g), in units of 10 g. */
const HEAVY = 6;

/** What the bar last showed, so the drink logged on another screen takes its piece once you're back. */
let shown: { night: number; had: number } | null = null;

/**
 * Your life tonight: full at the amount that has left you groggy or worse before (or the stick man's end, useNight), less a piece for every drink. Never a sign that
 * it's fine to drive or to have more: it only ever says what's gone and what tomorrow could be like.
 * `next`: the units of one more of the last drink.
 */
export default function LifeBar({ next = 0 }: { next?: number }) {
  const { own, full, had, ready } = useNight();
  const night = +thisDay();
  const bar = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef(() => {});
  const [seen, setSeen] = useState(() => (shown?.night === night ? shown.had : undefined));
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
      stop.current = crumble(canvas.current, { w: bar.current.clientWidth, h: bar.current.clientHeight }, leftAfter(was), leftAfter(had), STEPS);
      if (!reducedMotion()) bar.current.animate([{ transform: "none" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 200 });
      haptic("thud");
    }, had > was ? 500 : 0);
    return () => clearTimeout(id);
  }, [ready, had, full]);
  useEffect(() => () => stop.current(), []);

  if (!ready || had === undefined) return <div className="life" aria-hidden="true"><div className="life-row"><span className="life-face" /><div className="life-bar" /></div><p>{"\u00a0"}</p></div>;
  const units = seen ?? had;
  const life = leftAfter(units);
  // The face of the step the bar has come down to, in its colour: great (1) to awful (5), then nothing left (6).
  const mood = 6 - Math.max(0, Math.ceil(life * 5 - 1e-9));
  const left = Math.round((full - units) * 10) / 10;
  // The stick man's scale is long: what's already a lot is said well before the end of it.
  const heavy = !own && units >= HEAVY;
  const says = life <= 0 ? t("Tomorrow could be rough")
    : heavy ? t("That's a heavy night")
    : !own ? t("A heavy night starts at %{n} units", { n: HEAVY })
    : units && next && left <= next ? t("One more could be too many")
    : t("Units before a rough morning");
  const score = `${nf(Math.max(0, left))}/${nf(full)}`;
  return (
    <div className="life" data-over={life <= 0 || heavy || undefined}>
      <div className="life-row">
        <span className="life-face"><Face id={mood} size={46} /></span>
        <div className="life-bar" role="meter" aria-label={t("Your life tonight")} aria-valuemin={0} aria-valuemax={full} aria-valuenow={Math.max(0, left)} aria-valuetext={`${score} ${says}`} data-left={life > 0 || undefined}>
          <div className="life-room" ref={bar}>
            <span className="life-fill" data-broken={(life > 0 && life < 1) || undefined} style={{ "--life": `${life * 100}%`, background: STRIPES } as React.CSSProperties} />
            <canvas className="life-bits" ref={canvas} aria-hidden="true" />
          </div>
        </div>
      </div>
      <p><span>{says}</span> <b className="tabular">{score}</b></p>
    </div>
  );
}
