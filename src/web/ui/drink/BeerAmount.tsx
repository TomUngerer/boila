import { useEffect, useState, type CSSProperties, type HTMLAttributes, type ReactElement, type Ref } from "react";
import useStrings from "@/constants/strings";
import { tappable } from "../clink";
import { CountUp } from "../motion";
import { nf, t } from "../i18n";
import { useMounted } from "../motionPrefs";
import { FULL, GLASSES, type Glass, type Kind } from "./glasses";

const KEG = 30000;
const PINT = 500;
/** Drawn with its handle on the right, shown the other way round, as in the logo. */
const MUG = {
  body: "m101.33 166.18c-.23-.35-.34-.77-.34-1.19v-162.76c0-1.23-1-2.23-2.23-2.23h-93.76c-1.23 0-2.23 1-2.23 2.23v163.21c0 .42-.13.83-.34 1.19-1.91 3.13-2.96 7.31-2.14 9.84.52 1.6 1.31 2.6 2.49 3.22 1.54.82 3.76.99 6.94.99h84.61c3 0 5.13-.15 6.66-.84 1.33-.62 2.21-1.64 2.77-3.37.86-2.65-.33-7.12-2.42-10.28zm-12.12-6.01c0 1.23-1 2.22-2.22 2.22h-70.22c-1.23 0-2.23-1-2.23-2.22v-143.93c0-1.23 1-2.23 2.23-2.23h70.22c1.23 0 2.22 1 2.22 2.23z",
  handle: "m129.29 52.11-.15 49.2c-.03 8.62-6.13 15.59-13.64 15.57l-17.74-.05.04-14.55 7.79.02c6.38.02 11.58-5.91 11.6-13.24l.07-24.77c.02-7.33-5.14-13.29-11.52-13.31l-7.79-.02.04-14.55 17.74.05c7.51.02 13.57 7.03 13.55 15.65z",
  shade: "m63.64 14.01h25.57v148.38h-25.57z",
};

type Held = { ref?: Ref<HTMLSpanElement>; touch?: HTMLAttributes<HTMLSpanElement> };

/** What was in Today's glass when it was last on screen: it comes back with it, foam and all, and only what's new is poured. */
let shown = 0;

/** Today's glass, of the kind that's been picked. It fills by units, not ml: 2 cl of spirits count for more than a drop. The circle stays; only what's on it changes. */
export function AnyGlass({ kind, units = 0, drunk = false, size = 80, ref, touch }: { kind: Kind; units?: number; drunk?: boolean; size?: number } & Held) {
  const poured = useMounted();
  const [before] = useState(() => Math.min(shown, units));
  useEffect(() => { shown = units; }, [units]);
  const fill = Math.min((poured ? units : before) / FULL, 1);
  const box = { width: size * 1.3, height: size * 1.3 };
  return (
    // Only the mug comes down with the first drink, for its foam.
    <span ref={ref} {...touch} className="glass glass--disc glass--lit" data-empty={kind !== "beer" || !units || undefined} style={box} aria-hidden="true">
      {kind === "beer" ? <Mug fill={fill} size={size} on /> : <Drawn key={kind} kind={kind} fill={fill} drunk={drunk} size={size} />}
    </span>
  );
}

/** A glass that fills with orange up to `ml` (full, with foam, from a pint), or by `units` if they're given. Another `round` is another glass, poured already, on the same circle. */
export function BeerGlass({ ml = 0, units, size = 80, bg = false, round }: { ml?: number; units?: number; size?: number; bg?: boolean; round?: string }) {
  const on = useMounted();
  return (
    <span {...(bg ? {} : tappable)} className={bg ? "glass glass--disc" : "glass glass--disc glass--bare glass--lit"} data-empty={!ml || undefined} style={{ width: size * 1.3, height: size * 1.3 }} aria-hidden="true">
      <Mug key={round} fill={Math.min(units === undefined ? ml / PINT : units / FULL, 1)} size={size} on={on} />
    </span>
  );
}

function Mug({ fill, size, on }: { fill: number; size: number; on: boolean }) {
  // Full already when it arrives: its foam is just there. It drops in only when the glass gets full.
  const [still, setStill] = useState(on && fill >= 1);
  if (still && fill < 1) setStill(false);
  const box = { width: size * 1.3, height: size * 1.3 };
  return (
    <span className="glass glass-in" style={box}>
      {/* The shadow stays put while the glass rocks (clink.ts). */}
      <span className="glass-shadow" style={{ width: size * 0.66, height: size * 0.047, left: size * 0.28, top: size * 1.275 }} />
      <span className="glass glass-rock" style={box}>
        <span className="glass-inside" style={{ width: size * 0.46, height: size * 0.95 }}>
          {/* Until it's full, its surface stays level while the glass tips (clink.ts). A full one has its foam on top. */}
          <span className="glass-liquid" data-level={(fill > 0 && fill < 1) || undefined} style={{ height: `${(on ? fill : 0) * 100}%` }} />
        </span>
        <svg viewBox="0 0 129.29 180.67" height={size} style={{ marginRight: size * 0.14, scale: "-1 1" }}><path className="glass-shade" d={MUG.shade} fill="#222222" opacity="0.2" /><path d={MUG.body} fill="#222222" /><path d={MUG.handle} fill="#222222" /></svg>
        <img className="glass-foam" data-still={still || undefined} data-on={(on && fill >= 1) || undefined} src="/assets/images/foam.svg" alt="" style={{ height: size * 0.64, bottom: size * 0.635 }} />
      </span>
    </span>
  );
}

/** Any other glass (glasses.ts). */
function Drawn({ kind, fill, drunk, size }: { kind: Exclude<Kind, "beer">; fill: number; drunk: boolean; size: number }) {
  const g = GLASSES[kind];
  const [x, , w, h] = g.box, px = (size * g.tall) / h, foot = g.foot * px, side = size * 1.3, box = { width: side, height: side };
  return (
    <span className="glass glass-in" style={box}>
      <span className="glass-shadow" style={{ width: foot * 1.1, height: size * 0.047, left: (side - foot * 1.1) / 2, top: size * 1.275 }} />
      <span className="glass glass-rock" data-foot={(50 * foot) / side} style={box}>
        <svg viewBox={g.box.join(" ")} height={h * px} width={w * px}>
          {g.body ? <path d={g.body.shape} fill={g.body.colour} /> : null}
          {g.drink ? <path className="glass-pane" d={g.drink.inside} fill="none" /> : null}
          {g.drink ? <Level drink={g.drink} id={`in-${kind}`} x={x + w / 2} far={w * 3} px={px} fill={fill} /> : null}
          {g.label ? <path d={g.label.shape} fill={g.label.colour} /> : null}
          {g.shade ? <path className="glass-shade" d={g.shade} fill="#222222" opacity={g.dark ?? 0.2} /> : null}
          {g.opened && drunk ? <path d={g.opened} fill="#222222" /> : null}
          <path d={g.shape} fill="#222222" />
        </svg>
      </span>
    </span>
  );
}

/** What's in it: wider and deeper than the glass, so it stays level while the glass tips (clink.ts). `px`: how many px one of the drawing's units is. */
function Level({ drink, id, x, far, px, fill }: { drink: NonNullable<Glass["drink"]>; id: string; x: number; far: number; px: number; fill: number }) {
  const none = drink.empty + 2 / px;
  return (
    <>
      <clipPath id={id}><path d={drink.inside} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <g className="glass-drink" data-level style={{ translate: `0 ${none + (drink.full - none) * fill}px` }}>
          <rect x={x - far} width={far * 2} height={far} fill={drink.colour} />
          {drink.light ? <rect x={x - far} width={far * 2} height={2.5 / px} fill={drink.light} /> : null}
        </g>
      </g>
    </>
  );
}

export function Keg({ size = 80 }: { size?: number }) {
  const box = { width: size * 1.3, height: size * 1.3 };
  return (
    <span {...tappable} className="glass glass--disc glass--bare glass--lit" style={box} aria-hidden="true">
      <span className="glass glass-in" style={box}>
        <span className="glass-shadow" style={{ width: size * 0.84, height: size * 0.047, left: size * 0.27, top: size * 1.275 }} />
        <span className="glass glass-rock" data-foot={26} style={box}><img src="/assets/images/keg.svg" alt="" style={{ height: size }} /></span>
      </span>
    </span>
  );
}

/** "1 keg + 3 pints + 250 mL", drawn as kegs and glasses, as on the APK's Today. `round`: what it's the total of, when that changes.
 * `units`: one glass instead, filled by those, with the ml or litres under it. `drunk`: say that they are what was drunk, where units are shown too. */
export default function BeerAmount({ ml = 0, units, drunk, size = 80, round }: { ml: number; units?: number; drunk?: boolean; size?: number; round?: string }) {
  const { getString } = useStrings();
  const kegs = Math.floor(ml / KEG);
  const pints = Math.floor((ml - kegs * KEG) / PINT);
  const rest = Math.round(ml - kegs * KEG - pints * PINT);
  const parts: { key: string; icon: ReactElement; n?: number; unit: string }[] = [];
  const some = (n: number) => (drunk ? t(n < 2 ? "ml drunk (one)" : "ml drunk") : "ml");
  const litres = Math.round(ml / 100) / 10; // from one litre: "34 L", not "34 000 ml"
  if (units !== undefined && ml) parts.push({ key: ml < 1000 ? "d" : "l", icon: <BeerGlass ml={ml} units={units} size={size} round={round} />, ...(ml < 1000 ? { n: Math.round(ml), unit: some(ml) } : { n: litres, unit: drunk ? t(litres < 2 ? "L drunk (one)" : "L drunk") : "L" }) });
  else if (kegs) parts.push({ key: "k", icon: <Keg size={size} />, n: kegs, unit: getString(kegs === 1 ? "units.keg" : "units.kegs") });
  if (units === undefined && pints) parts.push({ key: "p", icon: <BeerGlass ml={PINT} size={size} round={round} />, n: pints, unit: getString(pints === 1 ? "units.pint" : "units.pints") });
  if (units === undefined && rest) parts.push({ key: "m", icon: <BeerGlass ml={rest} size={size} round={round} />, n: rest, unit: some(rest) });
  if (!parts.length) parts.push({ key: "0", icon: <BeerGlass size={size} round={round} />, unit: getString("units.empty") });
  const said = parts.map((p) => (p.n ? `${nf(p.n)} ${p.unit}` : p.unit)).join(" + ");
  return (
    <div className="amount" role="img" aria-label={said} style={{ "--around": `${size * 0.28}px` } as CSSProperties}>
      {parts.map((p, i) => (
        <span key={i} className="row" style={{ gap: 0 }}>
          {i > 0 ? <span className="amount-plus" aria-hidden="true">+</span> : null}
          <figure className="amount-part" aria-hidden="true" style={{ animationDelay: `${i * 90}ms` }}>
            {p.icon}
            <figcaption>{p.n ? <b><CountUp key={p.key} value={p.n} pop /></b> : null} {p.unit}</figcaption>
          </figure>
        </span>
      ))}
    </div>
  );
}
