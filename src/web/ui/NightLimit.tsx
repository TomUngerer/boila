import { WELLBEING_STATES } from "@/constants/Data";
import Face from "./Face";
import { nf, t } from "./i18n";
import { useNight } from "./useNight";

/**
 * A warning from your own mornings after: tonight's units against the amount that left you groggy (or worse) before.
 * `next`: the units of the drink about to be logged. `picked`: that drink is chosen, so say what it brings the night to.
 */
export default function NightLimit({ next = 0, picked }: { next?: number; picked?: boolean }) {
  const { limits, had } = useNight();
  if (!limits.length || had === undefined) return null;

  const then = Math.round((had + next) * 10) / 10;
  if (!(picked ? next : had)) return null;

  const reached = (units: number) => limits.filter((l) => units >= l.units).at(-1);
  const past = reached(had), ahead = reached(then);
  const crossing = ahead && ahead.state !== past?.state;
  const limit = (crossing ? ahead : past) ?? limits[0];
  const mood = WELLBEING_STATES.find((s) => s.id === limit.state)!;
  const why = t("%{mood} from %{n} units, going by your past nights", { mood: t(mood.label), n: nf(limit.units) });
  if (!past && !crossing) return <p className="limit-hint">{why}</p>;
  return (
    <div className="limit" role="status">
      <span className="limit-face"><Face id={mood.id} size={34} /></span>
      <p>
        <b>{crossing ? picked ? t("That would make %{n} units tonight", { n: nf(then) }) : t("One more could be too many") : t("Tomorrow could be rough")}</b>
        <small>{why}</small>
      </p>
    </div>
  );
}
