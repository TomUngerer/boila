import { useEffect, useRef, useState } from "react";
import useStrings from "@/constants/strings";
import { thisDay } from "@/helpers/night";
import { WELLBEING_STATES } from "@/constants/Data";
import { crumble } from "./crumble";
import Button from "./Button";
import Face from "./Face";
import Icon from "./Icon";
import Sheet from "./Sheet";
import { haptic } from "./haptics";
import { nf, t, units as unitCount } from "./i18n";
import { BLUE_STEPS, BLUE_STRIPES, STEPS, STRIPES } from "./lifeSteps";
import { reducedMotion } from "./motionPrefs";
import { lifeLeft, useNight } from "./useNight";

/** Where the WHO starts calling a night heavy drinking (60 g), in units of 10 g. */
const HEAVY = 6;

/** What the bar last showed, so the drink logged on another screen takes its piece once you're back. */
let shown: { night: number; had: number } | null = null;

/**
 * Your life tonight, in five steps from great to awful: each lasts as many units as have left you feeling that way
 * before, and every drink breaks a piece off. Never a sign that it's fine to drive or to have more: it only ever says
 * what's gone and what tomorrow could be like.
 */
export default function LifeBar() {
  const { own, steps, had, ready } = useNight();
  const { isMarseillais } = useStrings();
  const night = +thisDay();
  const bar = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stop = useRef(() => {});
  const [asking, setAsking] = useState(false);
  const [seen, setSeen] = useState(() => (shown?.night === night ? shown.had : undefined));
  const full = steps[steps.length - 1];
  const leftAfter = (units: number) => lifeLeft(units, steps);

  useEffect(() => {
    if (!ready || had === undefined) return;
    const was = seen ?? had;
    // Once the screen has settled: the piece goes where you can see it.
    const id = setTimeout(() => {
      shown = { night, had };
      setSeen(had);
      if (had <= was || !bar.current || !canvas.current || leftAfter(was) <= 0) return;
      stop.current(); // the last piece, if it's still falling
      stop.current = crumble(canvas.current, { w: bar.current.clientWidth, h: bar.current.clientHeight }, leftAfter(was), leftAfter(had), isMarseillais ? BLUE_STEPS : STEPS);
      if (!reducedMotion()) bar.current.animate([{ transform: "none" }, { transform: "translateX(-3px)" }, { transform: "translateX(3px)" }, { transform: "translateX(-2px)" }, { transform: "none" }], { duration: 200 });
      haptic("thud");
    }, had > was ? 500 : 0);
    return () => clearTimeout(id);
  }, [ready, had, full]);
  useEffect(() => () => stop.current(), []);

  if (!ready || had === undefined) return <div className="life" aria-hidden="true"><div className="life-row"><span className="life-face"><span className="sk" style={{ width: 46, height: 46, borderRadius: "50%" }} /></span><div className="life-bar" /></div><p>{"\u00a0"}</p></div>;
  const units = seen ?? had;
  const life = leftAfter(units);
  // The step it's come down to: great (0) to awful (4), then nothing left (5). An amount that has left you groggy is
  // still groggy; the stick man changes as he gets there.
  const at = steps.findIndex((s) => (own ? units <= s : units < s));
  const step = at < 0 ? steps.length : at;
  const left = Math.round((full - units) * 10) / 10;
  const heavy = units >= HEAVY;
  const hour = new Date().getHours(), late = units > 0 && (hour >= 23 || hour < 6);
  // No smile past a heavy night, however far your own limits are.
  const face = heavy ? Math.max(step, 2) : step;
  const says = step === steps.length ? t(own ? "Tomorrow could be rough" : "Can you still read this?")
    : own ? t("Tomorrow: %{mood}", { mood: t(WELLBEING_STATES[step].label) })
    // Something new at each step. The stick man's scale is long, so what's already a lot is said early on, in the second.
    : step === 4 ? t("Tomorrow's going to sting")
    : step === 3 ? t("Your bed is calling")
    : step === 2 ? t("Time for a big glass of water")
    : heavy ? t("That's a heavy night")
    : step === 1 ? t("Water between drinks helps")
    : t("A heavy night starts at %{n} units", { n: HEAVY });
  const so = t("%{n} units so far.", { n: nf(units) });
  return (
    <div className="life" data-over={heavy || step > 1 || undefined} data-late={late || undefined} data-none={!units || undefined}>
      <div className="life-row">
        <span className="life-face"><Face id={face + 1} size={46} /></span>
        <div className="life-bar" role="meter" aria-label={t("Your night so far")} aria-valuemin={0} aria-valuemax={full} aria-valuenow={Math.max(0, left)} aria-valuetext={`${so} ${says}`} data-left={life > 0 || undefined}>
          <div className="life-room" ref={bar}>
            <span className="life-fill" data-broken={(life > 0 && life < 1) || undefined} style={{ "--life": `${life * 100}%`, background: isMarseillais ? BLUE_STRIPES : STRIPES } as React.CSSProperties} />
            <span className="life-mark" aria-hidden="true" style={{ left: `${leftAfter(HEAVY) * 100}%` }}><b>{HEAVY}</b></span>
            <canvas className="life-bits" ref={canvas} aria-hidden="true" />
          </div>
        </div>
      </div>
      <p><span>{says}</span> <button type="button" className="life-score" aria-label={t("What does this count?")} onClick={() => setAsking(true)}><Icon name="circle-question" size={14} /></button></p>
      <Sheet open={asking} onClose={() => setAsking(false)} title={t("Your life bar")}>
        <div className="stack-sm units-sheet">
          <p>{t("The bar starts the night full, and each drink breaks a piece off. You've had %{n} so far.", { n: unitCount(units) })} {t("The mark is at %{n} units: from there on, it's a heavy night.", { n: HEAVY })}</p>
          <p>{t("The lower it gets, the rougher tomorrow could be.")} {t(own ? "It's set from how you felt after your past nights." : "Say how you feel the day after, and it will learn what suits you.")}</p>
          <p className="small muted">{t("It's a guide, not a target, and never a sign that you can drive.")}</p>
          <Button press={() => setAsking(false)}>{t("Got it")}</Button>
        </div>
      </Sheet>
    </div>
  );
}
