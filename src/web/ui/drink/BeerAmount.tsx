import type { CSSProperties, HTMLAttributes, ReactElement, Ref } from "react";
import useStrings from "@/constants/strings";
import { CountUp } from "../motion";
import { useMounted } from "../motionPrefs";

const KEG = 30000;
const PINT = 500;

/** A glass that fills with orange up to `ml` (full, with foam, from a pint). */
export function BeerGlass({ ml = 0, size = 80, bg = false, ref, touch }: { ml?: number; size?: number; bg?: boolean; ref?: Ref<HTMLSpanElement>; touch?: HTMLAttributes<HTMLSpanElement> }) {
  const fill = Math.min(ml / PINT, 1);
  const on = useMounted();
  const drink = (
    <>
      <span className="glass-inside" style={{ width: size * 0.46, height: size * 0.95 }}>
        {/* Under a pint, its surface stays level while the glass tips (clink.ts). A full one has its foam on top. */}
        <span className="glass-liquid" data-level={(fill > 0 && fill < 1) || undefined} style={{ height: `${(on ? fill : 0) * 100}%` }} />
      </span>
      <img src="/assets/images/glass.svg" alt="" style={{ height: size, marginLeft: size * 0.14 }} />
      <img className="glass-foam" data-on={(on && ml >= PINT) || undefined} src="/assets/images/foam.svg" alt="" style={{ height: size * 0.64, bottom: size * 0.635 }} />
    </>
  );
  const box = { width: size * 1.3, height: size * 1.3 };
  return (
    <span ref={ref} {...touch} className={bg ? "glass glass--disc" : "glass glass--disc glass--bare"} data-empty={!fill || undefined} style={box} aria-hidden="true">
      <span className="glass glass-in" style={box}>
        {/* The shadow stays put while the glass rocks (clink.ts). */}
        <span className="glass-shadow" style={{ width: size * 0.66, height: size * 0.047, left: size * 0.36, top: size * 1.275 }} />
        <span className="glass glass-rock" style={box}>{drink}</span>
      </span>
    </span>
  );
}

export function Keg({ size = 80 }: { size?: number }) {
  const box = { width: size * 1.3, height: size * 1.3 };
  return (
    <span className="glass glass--disc glass--bare" style={box} aria-hidden="true">
      <span className="glass glass-in" style={box}>
        <span className="glass-shadow" style={{ width: size * 0.84, height: size * 0.047, left: size * 0.27, top: size * 1.275 }} />
        <img src="/assets/images/keg.svg" alt="" style={{ height: size }} />
      </span>
    </span>
  );
}

/** "1 keg + 3 pints + 250 mL", drawn as kegs and glasses, as on the APK's Today. */
export default function BeerAmount({ ml = 0, size = 80 }: { ml: number; size?: number }) {
  const { getString } = useStrings();
  const kegs = Math.floor(ml / KEG);
  const pints = Math.floor((ml - kegs * KEG) / PINT);
  const rest = Math.round(ml - kegs * KEG - pints * PINT);
  const parts: { key: string; icon: ReactElement; n: number; unit: string }[] = [];
  if (kegs) parts.push({ key: "k", icon: <Keg size={size} />, n: kegs, unit: getString(kegs === 1 ? "units.keg" : "units.kegs") });
  if (pints) parts.push({ key: "p", icon: <BeerGlass ml={PINT} size={size} />, n: pints, unit: getString(pints === 1 ? "units.pint" : "units.pints") });
  if (rest) parts.push({ key: "m", icon: <BeerGlass ml={rest} size={size} />, n: rest, unit: "ml" });
  const said = parts.map((p) => `${p.n} ${p.unit}`).join(" + ");
  if (!parts.length) {
    return (
      <div className="amount" role="img" aria-label={getString("units.empty")}>
        <figure className="amount-part"><BeerGlass size={size} /><figcaption>{getString("units.empty")}</figcaption></figure>
      </div>
    );
  }
  return (
    <div className="amount" role="img" aria-label={said} style={{ "--around": `${size * 0.28}px` } as CSSProperties}>
      {parts.map((p, i) => (
        <span key={p.key} className="row" style={{ gap: 0 }}>
          {i > 0 ? <span className="amount-plus" aria-hidden="true">+</span> : null}
          <figure className="amount-part" aria-hidden="true" style={{ animationDelay: `${i * 90}ms` }}>
            {p.icon}
            <figcaption><b><CountUp value={p.n} pop /></b> {p.unit}</figcaption>
          </figure>
        </span>
      ))}
    </div>
  );
}
