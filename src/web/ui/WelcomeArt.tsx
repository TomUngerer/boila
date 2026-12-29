import { useEffect, useRef, useState } from "react";
import { crumble } from "./crumble";
import Face from "./Face";
import { BeerGlass } from "./drink/BeerAmount";
import { STEPS, STRIPES } from "./lifeSteps";
import { reducedMotion } from "./motionPrefs";

/** The moving drawings of the welcome screens. Each plays once; a tap plays it again. */

/** A pint poured in four goes. */
export function PintDemo({ label }: { label: string }) {
  const [round, setRound] = useState(0);
  const [poured, setPoured] = useState(() => (reducedMotion() ? 4 : 0));
  useEffect(() => {
    if (reducedMotion()) return;
    setPoured(0);
    const ids = [1, 2, 3, 4].map((n) => setTimeout(() => setPoured(n), 200 + n * 550));
    return () => ids.forEach(clearTimeout);
  }, [round]);
  return <button type="button" className="welcome-demo" aria-label={label} onClick={() => setRound((r) => r + 1)}><BeerGlass ml={poured * 125} size={130} bg /></button>;
}

/** The life bar losing its five steps, the face going with it, then a new day. */
export function LifeDemo({ label }: { label: string }) {
  const [round, setRound] = useState(0);
  const [gone, setGone] = useState(() => (reducedMotion() ? 2 : 0));
  const bar = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reducedMotion()) return;
    setGone(0);
    let stop = () => {};
    const lose = (n: number) => {
      setGone(n);
      stop();
      if (bar.current && canvas.current) stop = crumble(canvas.current, { w: bar.current.clientWidth, h: bar.current.clientHeight }, 1 - (n - 1) / 5, 1 - n / 5, STEPS);
    };
    const ids = [1, 2, 3, 4, 5].map((n) => setTimeout(() => lose(n), n * 1100));
    ids.push(setTimeout(() => setGone(0), 7600));
    return () => { ids.forEach(clearTimeout); stop(); };
  }, [round]);
  const life = 1 - gone / 5;
  return (
    <button type="button" className="welcome-demo life" aria-label={label} onClick={() => setRound((r) => r + 1)}>
      <span className="life-row">
        <span className="life-face"><Face id={gone + 1} size={46} /></span>
        <span className="life-bar" data-left={life > 0 || undefined}>
          <span className="life-room" ref={bar}>
            <span className="life-fill" data-broken={(life > 0 && life < 1) || undefined} style={{ "--life": `${life * 100}%`, background: STRIPES } as React.CSSProperties} />
            <canvas className="life-bits" ref={canvas} aria-hidden="true" />
          </span>
        </span>
      </span>
    </button>
  );
}
