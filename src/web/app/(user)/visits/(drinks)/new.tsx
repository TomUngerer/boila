import { useMemo, useState } from "react";
import { addDays, addMinutes, format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useSelectedDateQuery, useSelectedDrinkQuery, useSelectedVisitDrinksQuery } from "@/api/selected";
import { calculateUnits } from "@/helpers/calculateUnits";
import useStrings from "@/constants/strings";
import { router, useLocalSearchParams } from "../../../../router";
import Button from "../../../../ui/Button";
import { haptic } from "../../../../ui/haptics";
import Icon from "../../../../ui/Icon";
import { fromLocalInput, toLocalInput } from "../../../../ui/dates";
import { t } from "../../../../ui/i18n";

const SIZES = [
  { ml: 250, key: "units.half", icon: "/assets/images/quickadd-half.svg" },
  { ml: 330, key: "units.bottle", icon: "/assets/images/quickadd-bottle.svg" },
  { ml: 425, key: "units.schooner", icon: "/assets/images/quickadd-schooner.svg" },
  { ml: 500, key: "units.pint", icon: "/assets/images/quickadd-pint.svg" },
];

/**
 * When a new drink was probably had: after the last one, by the same gap as between the
 * last two (15 min to 2 h), else 30 min; the first one at the visit's start. Not before
 * the start, not in the future.
 */
function nextTime(start: Date, drinks: { date: string }[]): Date {
  const times = drinks.map((x) => new Date(x.date)).filter((x) => !Number.isNaN(+x));
  let at = start;
  if (times.length) {
    const last = times[times.length - 1];
    const gap = times.length > 1 ? Math.min(120, Math.max(15, Math.round((+last - +times[times.length - 2]) / 60000))) : 30;
    at = addMinutes(last, gap);
  }
  if (at < start) at = start;
  const now = new Date();
  return at > now ? (start > now ? start : now) : at;
}

/** One drink for the visit being added or edited; saved with the visit. */
export default function NewVisitDrink() {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: picked } = useSelectedDateQuery();
  const { data: drink } = useSelectedDrinkQuery();
  const { data: list } = useSelectedVisitDrinksQuery();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const editing: any = edit ? ((list as any[]) ?? []).find((x: any) => x.id === edit) : null;
  // When the visit starts (its day and time).
  const start = useMemo(() => (picked ? new Date(picked as any) : new Date()), [picked]);
  // The drinks already on the visit, in order; a new one follows on from the last.
  const others = useMemo(() => ((list as any[]) ?? []).filter((x: any) => x.id !== editing?.id).sort((a: any, b: any) => +new Date(a.date) - +new Date(b.date)), [list, editing?.id]);
  const last: any = others[others.length - 1] ?? null;
  const [date, setDate] = useState(() => (editing?.date ? new Date(editing.date) : nextTime(start, others)));
  const [ml, setMl] = useState(editing ? String(editing.amount) : last ? String(last.amount) : "");
  const [error, setError] = useState("");
  // Adding: the same as last time until you pick another.
  const d: any = drink ?? (!editing ? last?.drink : null) ?? null;

  const submit = () => {
    const n = Number(ml);
    if (!d) return setError(getString("edit_drink.drink.error"));
    if (!ml) return setError(getString("edit_drink.size.error"));
    if (n < 10) return setError(getString("edit_drink.size.error_small"));
    if (n >= 1000) return setError(getString("edit_drink.size.error_large"));
    const row = { id: editing?.id ?? crypto.randomUUID(), drink: { id: d.id, name: d.name, alcohol_percentage: d.alcohol_percentage }, amount: n, date: date.toString() };
    const rows = (list as any[]) ?? [];
    queryClient.setQueryData(["selected", "visit_drinks"], editing ? rows.map((x: any) => (x.id === editing.id ? row : x)) : [...rows, row]);
    queryClient.setQueryData(["selected", "drink"], null);
    router.back();
  };
  // Only the time is picked: on the visit's day, or the next one when it's earlier than
  // the visit's start (00:30 after a 22:00 start is after midnight). Never in the future.
  const onTime = (v: string) => {
    let at = fromLocalInput(`${toLocalInput(start).slice(0, 10)}T${v}`);
    if (at < start) at = addDays(at, 1);
    if (at.getTime() > Date.now()) { setError(t("Pick a time that isn't in the future.")); return setDate(new Date(Math.max(Date.now(), +start))); }
    setError("");
    setDate(at);
  };
  return (
    <form className="page ad" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <section className="ad-drink">
        <span className="ad-label" id="ad-drink-label">{getString("edit_drink.drink.label")}</span>
        <button type="button" className="ad-select" data-selected={d ? "" : undefined} aria-labelledby="ad-drink-label" onClick={() => router.push("/searchDrinks")}>
          <span>{d?.name ?? getString("edit_drink.drink.placeholder")}</span>
          <Icon name={d ? "check" : "caret-down"} size={18} />
        </button>
      </section>

      <div className="vf-row vf-when ad-when">
        <span className="vf-pick" aria-disabled="true">
          <span>{format(date, "dd/MM/yyyy")}</span><Icon name="chevron-down" size={14} />
        </span>
        <label className="vf-pick">
          <span>{format(date, "HH:mm")}</span><Icon name="chevron-down" size={14} />
          <input type="time" name="drink-time" aria-label={t("Time")} value={toLocalInput(date).slice(11)} onChange={(e) => onTime(e.target.value)} required />
        </label>
      </div>

      <section className="ad-amount">
        <div className="ad-quick" role="group" aria-label={getString("edit_drink.size.label")}>
          {SIZES.map((s) => (
            <button key={s.ml} type="button" className="ad-size" aria-pressed={Number(ml) === s.ml} onClick={() => { haptic(); setMl(String(s.ml)); setError(""); }}>
              <span className="ad-size-icon"><img src={s.icon} alt="" width={40} height={40} /></span>
              <b>{getString(s.key)}</b>
              <span>({s.ml} ml)</span>
            </button>
          ))}
        </div>
        <label className="ad-label" htmlFor="ad-ml">{getString("edit_drink.size.label")}</label>
        <span className="ad-input">
          <input id="ad-ml" name="ml" maxLength={4} inputMode="numeric" pattern="[0-9]*" placeholder="0" value={ml} onFocus={(e) => e.target.select()} onChange={(e) => setMl(e.target.value.replace(/[^0-9]/g, ""))} />
          <span>ml</span>
        </span>
        {d?.alcohol_percentage && ml ? <p className="ad-units">= <b>{calculateUnits(Number(ml), d.alcohol_percentage)}</b> {t("units")}</p> : null}
      </section>

      <div className="ad-foot">
        <Button type="submit" block>{getString(editing ? "edit_drink.button" : "edit_drink.title")}</Button>
        {error ? <p className="ad-error" role="alert">{error}</p> : null}
        <button type="button" className="vf-cancel" onClick={() => router.back()}>{getString("edit_drink.cancel")}</button>
      </div>
    </form>
  );
}
