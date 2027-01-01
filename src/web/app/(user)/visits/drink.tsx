import { useEffect, useMemo, useState } from "react";
import { addDays, addMinutes, format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useDrink, useDrinkList } from "@/api/drinks";
import { useSelectedDateQuery, useSelectedDrinkQuery, useSelectedVisitDrinksQuery } from "@/api/selected";
import { calculateUnits } from "@/helpers/calculateUnits";
import { useSaveVisitDrinks } from "@/api/visit_drinks";
import { useUpdateUserVisit } from "@/api/visits";
import useStrings from "@/constants/strings";
import { router, Screen, useLocalSearchParams } from "../../../router";
import BigButton from "../../../ui/BigButton";
import { kindOf, lastMl, plainMl, type Kind } from "../../../ui/drinkSizes";
import Icon from "../../../ui/Icon";
import { TimePick } from "../../../ui/Picks";
import { timeOnVisit, toLocalInput } from "../../../ui/dates";
import { friendlyError } from "../../../ui/errors";
import { t, unitWord } from "../../../ui/i18n";
import { toast } from "../../../ui/toast";
import { newId } from "../../../ui/newId";
import SizeButtons from "../../../ui/SizeButtons";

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

/** One drink for the visit being added or edited; saved with the visit. Opened straight from the Calendar (`visit`), it saves by itself. */
export default function NewVisitDrink() {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: picked } = useSelectedDateQuery();
  const { data: drink } = useSelectedDrinkQuery();
  const { data: list } = useSelectedVisitDrinksQuery();
  const { edit, visit } = useLocalSearchParams<{ edit?: string; visit?: string }>();
  const save = useSaveVisitDrinks(), move = useUpdateUserVisit();
  const editing: any = edit ? ((list as any[]) ?? []).find((x: any) => x.id === edit) : null;
  // Opened in a new tab: which drink it was isn't known here, but its visit is.
  const lost = !!visit && !!edit && !editing;
  useEffect(() => { if (lost) router.replace(`/visits/${visit}/edit`); }, [lost]);
  // When the visit starts (its day and time).
  const start = useMemo(() => (picked ? new Date(picked as any) : new Date()), [picked]);
  // The drinks already on the visit, in order; a new one follows on from the last.
  const others = useMemo(() => ((list as any[]) ?? []).filter((x: any) => x.id !== editing?.id).sort((a: any, b: any) => +new Date(a.date) - +new Date(b.date)), [list, editing?.id]);
  const last: any = others[others.length - 1] ?? null;
  const [date, setDate] = useState(() => (editing?.date ? new Date(editing.date) : nextTime(start, others)));
  const [typed, setMl] = useState<string | null>(null);
  const [error, setError] = useState("");
  // Adding: the same as last time until you pick another.
  const d: any = drink ?? (!editing ? last?.drink : null) ?? null;
  // The visit only keeps names: what kind of drink it is comes from the drinks list.
  const { data: all, isPending: loadingAll } = useDrinkList();
  const { data: own, isPending: loadingOwn } = useDrink(d?.id ?? null); // one just added may not be in the list yet
  const known = (id: any): any => (all as any[] | undefined)?.find((x) => Number(x.id) === Number(id)) ?? (own && Number(own.id) === Number(id) ? own : null);
  const kindFor = (id: any): Kind | null => { const x = known(id); return x ? kindOf(x) : null; };
  const kind: Kind | null = !d ? "beer" : kindFor(d.id) ?? (loadingAll || loadingOwn ? null : "beer");
  // Until you pick a size: this drink's own, then the last of the same kind on this visit, then your usual. Never a pint of wine.
  const suggested = () => {
    if (!d) return "";
    const had = [...others, ...(editing ? [editing] : [])].reverse();
    const like = had.find((x: any) => Number(x.drink?.id) === Number(d.id)) ?? (kind ? had.find((x: any) => kindFor(x.drink?.id) === kind) : null);
    return String(like?.amount ?? (kind ? lastMl(d.id, kind) || plainMl(known(d.id)) : ""));
  };
  const ml = typed ?? suggested();
  const abv = d?.alcohol_percentage ?? known(d?.id)?.alcohol_percentage;

  const submit = async () => {
    const n = Number(ml);
    if (!d) return setError(getString("edit_drink.drink.error"));
    if (!ml) return setError(getString("edit_drink.size.error"));
    if (n < 10) return setError(getString("edit_drink.size.error_small"));
    if (n >= 1000) return setError(getString("edit_drink.size.error_large"));
    const row = { id: editing?.id ?? newId(), drink: { id: d.id, name: d.name, alcohol_percentage: d.alcohol_percentage }, amount: n, date: date.toString() };
    const rows = (list as any[]) ?? [];
    const next = editing ? rows.map((x: any) => (x.id === editing.id ? row : x)) : [...rows, row];
    if (visit && editing) {
      setError("");
      try {
        await save.mutateAsync({ visitId: visit, drinks: next.map((x: any) => ({ id: x.id, drink_id: Number(x.drink.id), ml: Number(x.amount), timestamp: new Date(x.date ?? start).toISOString(), alcohol_percentage: x.drink.alcohol_percentage ?? null })) });
        // Had before the visit's start: the visit started then.
        if (date < start) await move.mutateAsync({ id: visit, timestamp: date });
      } catch (e) {
        return setError(friendlyError(e as Error, t("Couldn't save. Try again.")));
      }
      // What was picked is dropped once the Calendar shows (carry.ts), not under your eyes.
      toast(t("Drink updated"));
      return router.back();
    }
    queryClient.setQueryData(["selected", "visit_drinks"], next);
    // Had before the visit's start: the visit started then.
    if (date < start) queryClient.setQueryData(["selected", "date"], date.toString());
    queryClient.setQueryData(["selected", "drink"], null);
    router.back();
  };
  // Only the time is picked; its day follows from the visit's start. Never in the future.
  const onTime = (v: string) => {
    const at = timeOnVisit(start, v);
    if (!at) { setError(t("Pick a time that isn't in the future.")); return setDate(new Date(Math.max(Date.now(), +start))); }
    setError("");
    setDate(at);
  };
  return (
    <>
    {editing ? <Screen options={{ title: t("Edit drink") }} /> : null}
    <form className="page visit-form" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
      <div className="vf-row vf-place-row">
        <button type="button" className="vf-place" aria-label={`${getString("edit_drink.drink.label")} ${d?.name ?? ""}`} onClick={() => router.push("/search/drinks")}>
          <span className={d ? "" : "muted"}>{d?.name ?? getString("edit_drink.drink.placeholder")}</span>
          <Icon name="caret-down" />
        </button>
      </div>

      <div className="vf-row vf-when">
        <span className="vf-pick" aria-disabled="true">
          <span>{format(date, "dd/MM/yyyy")}</span><Icon name="chevron-down" size={14} />
        </span>
        <TimePick value={toLocalInput(date).slice(11)} onChange={onTime} />
      </div>

      <section className="vf-size">
        <SizeButtons kind={kind} ml={Number(ml)} onPick={(n) => { setMl(String(n)); setError(""); }} label={getString("edit_drink.size.label")} />
        <label className="pour-other">
          <span>{t("Other size")}</span>
          <input className="input" name="ml" maxLength={4} inputMode="numeric" pattern="[0-9]*" placeholder="0" value={ml} onFocus={(e) => e.target.select()} onChange={(e) => setMl(e.target.value.replace(/[^0-9]/g, ""))} />
          <span>ml</span>
        </label>
        {abv && ml ? <p className="vf-units">= <b>{calculateUnits(Number(ml), abv)}</b> {unitWord(calculateUnits(Number(ml), abv))}</p> : null}
      </section>

      <div className="flow-foot step-foot vf-foot">
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
        <BigButton loading={save.isPending || move.isPending} onClick={submit}>{getString(editing ? "edit_drink.button" : "edit_drink.title")}</BigButton>
        <button type="button" className="step-cancel" onClick={() => router.back()}>{getString("edit_drink.cancel")}</button>
      </div>
    </form>
    </>
  );
}
