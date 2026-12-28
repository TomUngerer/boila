import { fmtSize, SIZES, type Kind } from "./drinkSizes";
import { haptic } from "./haptics";
import { t } from "./i18n";

/** The usual sizes for a kind of drink; none until the kind is known. */
export default function SizeButtons({ kind, ml, onPick, label }: { kind: Kind | null; ml: number; onPick: (ml: number) => void; label: string }) {
  return (
    <fieldset className="pours">
      <legend className="sr-only">{label}</legend>
      {(kind ? SIZES[kind] : []).map((s) => (
        <button key={s.ml} type="button" className="big pour" data-tone="paper" aria-pressed={ml === s.ml} onClick={() => { haptic(); onPick(s.ml); }}>
          <img src={s.icon} alt="" width={36} height={36} style={s.scale ? { transform: `scale(${s.scale})` } : undefined} />
          <span>{t(s.label)}</span>
          <small>{fmtSize(s.ml)}</small>
        </button>
      ))}
    </fieldset>
  );
}
