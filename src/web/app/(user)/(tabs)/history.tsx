import { useEffect, useState, useMemo } from "react";
import { addDays, addWeeks, format, isFuture, isSameDay, isThisYear, isToday, startOfDay, startOfWeek, subDays, subWeeks, setHours, setMinutes } from "date-fns";
import { fr } from "date-fns/locale";
import { useQueryClient } from "@tanstack/react-query";
import { useUserVisitCurrent, useUserVisitListByPeriod } from "@/api/visits";
import { useUserVisitStatsByPeriod } from "@/api/visits/visit_stats";
import { useInsertWellbeing, useUpdateWellbeing, useWellbeing } from "@/api/wellbeing";
import { WELLBEING_STATES } from "@/constants/Data";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router, Screen, useLocalSearchParams } from "../../../router";
import AvatarGroup from "../../../ui/AvatarGroup";
import BigButton from "../../../ui/BigButton";
import DayWheel from "../../../ui/DayWheel";
import SwipeRow from "../../../ui/SwipeRow";
import { useRemoveDrink } from "../../../ui/useLogDrink";
import UnitsInfo from "../../../ui/UnitsInfo";
import Icon from "../../../ui/Icon";
import { Empty, SkeletonList } from "../../../ui/State";
import { t, units, ml, nf, currentLang } from "../../../ui/i18n";


/** Calendar: one day at a time, with its visits, totals and how you felt. */
export default function History() {
  const { userId } = useAuth();
  const { language } = useStrings();
  const locale = language === "fr" ? fr : undefined;
  // /history?day=2026-12-25 opens on that day (the morning card on Today links here).
  const { day } = useLocalSearchParams<{ day?: string }>();
  const [date, setDate] = useState(() => {
    const d = day ? new Date(`${day}T12:00:00`) : new Date();
    return startOfDay(isNaN(d.getTime()) || isFuture(d) ? new Date() : d);
  });
  const { data, isPending } = useUserVisitListByPeriod(userId, date, "day");
  const visits: any[] = data?.visits ?? [];
  // Which days in the wheel have check-ins (a dot under the date): the months on either side of it.
  const { data: monthBefore } = useUserVisitListByPeriod(userId, subDays(date, 9), "month");
  const { data: monthAfter } = useUserVisitListByPeriod(userId, addDays(date, 9), "month");
  const logged = useMemo(() => new Set([...(monthBefore?.visits ?? []), ...(monthAfter?.visits ?? [])].map((v: any) => format(new Date(v.timestamp), "yyyy-MM-dd"))), [monthBefore, monthAfter]);
  const go = (d: Date) => setDate(startOfDay(isFuture(d) ? new Date() : d));
  // "How did you feel after?" makes sense once the night is over: at the top for past days,
  // at the bottom for today once nothing is open, and not at all mid-visit.
  const { data: open } = useUserVisitCurrent(userId);
  const askFirst = visits.length > 0 && !isToday(date);
  const askLater = visits.length > 0 && isToday(date) && !open?.id;

  // Arrow keys move a day, like flipping pages.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea, select")) return;
      if (e.key === "ArrowLeft") go(subDays(date, 1));
      if (e.key === "ArrowRight" && !isToday(date)) go(addDays(date, 1));
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [date]);

  return (
    <>
      <Screen options={{ headerShown: false, title: "Calendar" }} />
      <div className="cal-head">
        <div className="cal-bar">
          <div className="cal-nav page page--wide">
            <button type="button" className="icon-btn" aria-label={t("Previous week")} onClick={() => go(subWeeks(date, 1))}><Icon name="angles-left" /></button>
            <button type="button" className="icon-btn" aria-label={t("Previous day")} onClick={() => go(subDays(date, 1))}><Icon name="angle-left" /></button>
            <button type="button" className="cal-month" onClick={() => go(new Date())} disabled={isToday(date)} title={t("Back to today")}>
              <h1>{format(date, isThisYear(date) ? "MMMM" : "MMM y", { locale })}</h1>
              {!isToday(date) ? <span className="cal-today-pill">{t("Back to today")}</span> : null}
            </button>
            <button type="button" className="icon-btn" aria-label={t("Next day")} onClick={() => go(addDays(date, 1))} disabled={isToday(date)}><Icon name="angle-right" /></button>
            <button type="button" className="icon-btn" aria-label={t("Next week")} onClick={() => go(addWeeks(date, 1))} disabled={isToday(date)}><Icon name="angles-right" /></button>
          </div>
        </div>
        <div className="page page--wide">
          <DayWheel date={date} onChange={go} locale={locale} logged={logged} />
        </div>
      </div>

      <div className="page page--wide cal slab">
        <div className="split">
          <div className="stack">
            <h2 className="sr-only">{format(date, "EEEE d MMMM", { locale })}</h2>
            {askFirst ? <Wellbeing date={date} /> : null}
            {isPending ? <SkeletonList rows={2} /> : visits.length === 0 ? (
              <Empty icon={<Icon name="calendar" regular size={28} />} title={t("Nothing logged this day.")}>{t("Forgot to check in? Add the visit below.")}</Empty>
            ) : visits.map((v) => <Visit key={v.id} visit={v} />)}
            <AddVisit date={date} />
          </div>
          <aside className="stack">
            {userId ? (
              <div className="grid grid--2 cal-totals">
                <Totals userId={userId} date={date} type="day" />
                <Totals userId={userId} date={date} type="week" />
              </div>
            ) : null}
            {askLater ? <Wellbeing date={date} /> : null}
          </aside>
        </div>
      </div>
    </>
  );
}

function Visit({ visit }: { visit: any }) {
  const queryClient = useQueryClient();
  const drinks = [...(visit.drinks ?? [])].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  /** Opens the visit to edit it; with a drink, on that drink (Back then shows the visit, to save it). */
  const edit = (one?: any) => {
    queryClient.setQueryData(["selected", "drink"], one ? { id: one.drink_id, name: one.name } : null);
    queryClient.setQueryData(["selected", "location"], visit.location);
    queryClient.setQueryData(["selected", "date"], visit.timestamp ? new Date(visit.timestamp) : new Date());
    queryClient.setQueryData(["selected", "users"], visit.attendees || []);
    queryClient.setQueryData(["selected", "visit_drinks"], (visit.drinks ?? []).map((d: any) => ({ id: d.id, drink: { id: d.drink_id, name: d.name }, date: d.timestamp, amount: d.ml })));
    router.push({ pathname: "/visits/edit", params: { id: visit.id } });
    if (one) router.push({ pathname: "/visits/drink", params: { edit: one.id } });
  };
  const remove = useRemoveDrink();
  const name = visit.location?.name ?? t("Somewhere");
  // The same drink and size in a row is one row: "Guinness, 500 ml x4". Its arrow opens the run into single drinks.
  const [expanded, setExpanded] = useState(false);
  const runs = drinks.reduce((acc: any[][], d: any) => {
    const prev = acc[acc.length - 1];
    if (prev && prev[0].drink_id === d.drink_id && prev[0].ml === d.ml) prev.push(d);
    else acc.push([d]);
    return acc;
  }, []);
  return (
    <article className="visit">
      <header className="visit-head">
        <time className="visit-time">{format(new Date(visit.timestamp), currentLang() === "fr" ? "H' h 'mm" : "HH:mm")}</time>
        <h3 className="visit-name">{visit.location ? <Link href={`/locations/${visit.location.id}`}>{name}</Link> : name}</h3>
        {visit.is_private ? <span className="visit-private" title={t("Private visit")} aria-label={t("Private visit")}><Icon name="user-secret" size={14} /></span> : null}
      </header>
      {visit.attendees?.length ? <div className="visit-with"><span className="muted small">{t("with")}</span><AvatarGroup userIds={visit.attendees} size={32} max={5} /></div> : null}
      {drinks.length ? (
        <>
          <ul className="visit-drinks">
            {(expanded ? drinks.map((d: any) => [d]) : runs).map((run: any[]) => {
              const d = run[0];
              const ts = run.map((x: any) => new Date(x.timestamp).getTime());
              // First and last time, one above the other; a drink with no time has none.
              const times = d.timestamp ? [...new Set([Math.min(...ts), Math.max(...ts)].map((x) => format(new Date(x), "HH:mm")))] : [];
              const several = run.length > 1;
              const change = () => (several ? setExpanded(true) : edit(d));
              return (
                <SwipeRow key={d.id}
                  edit={{ label: t(several ? "Show" : "Edit"), name: t(several ? "Show each %{drink}, to edit one" : "Edit %{drink}", { drink: d.name }), icon: several ? "chevron-down" : "pen", run: change }}
                  // Several in one row: one at a time, the last one first.
                  remove={{ label: t(several ? "Remove 1" : "Delete"), name: t(several ? "Remove one %{drink}" : "Delete %{drink}", { drink: d.name }), icon: "trash", run: () => remove(visit.id, d) }}>
                  <div className="visit-row">
                    <span className="visit-row-time">{times.map((x) => <time key={x}>{x}</time>)}</span>
                    <Link href={`/drinks/${d.drink_id}`} className="visit-row-body">
                      <span className="visit-row-name">{d.name}</span>
                      <span className="visit-row-sub">{ml(d.ml)}{run.length > 1 ? <b> x{run.length}</b> : null} • {units(run.reduce((n: number, x: any) => n + (x.units ?? 0), 0))}</span>
                    </Link>
                    {several ? <button type="button" className="visit-row-edit" onClick={change} aria-label={t("Show each %{drink}, to edit one", { drink: d.name })}><Icon name="chevron-down" size={17} /></button> : null}
                  </div>
                </SwipeRow>
              );
            })}
          </ul>
          {runs.length < drinks.length ? (
            <button type="button" className="link small visit-expand" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
              {expanded ? t("Hide") : t("Show each drink")} ({drinks.length})
            </button>
          ) : null}
        </>
      ) : <p className="muted small">{t("No drinks logged.")}</p>}
      <button type="button" className="visit-edit" onClick={() => edit()} aria-label={t("Edit the visit to %{place} at %{time}", { place: name, time: format(new Date(visit.timestamp), "HH:mm") })}>{t("edit")} <Icon name="pen" size={12} /></button>
    </article>
  );
}

function AddVisit({ date }: { date: Date }) {
  const queryClient = useQueryClient();
  const add = () => {
    queryClient.setQueryData(["selected", "location"], null);
    queryClient.setQueryData(["selected", "users"], []);
    queryClient.setQueryData(["selected", "drink"], null);
    queryClient.setQueryData(["selected", "visit_drinks"], []);
    // A likely start, not midnight: now for today, 20:00 for a past day.
    const start = isSameDay(date, new Date()) ? new Date() : setMinutes(setHours(startOfDay(date), 20), 0);
    queryClient.setQueryData(["selected", "date"], start.toString());
    router.push("/visits/new");
  };
  return <BigButton className="cal-add" onClick={add}>{t("Add a visit")}</BigButton>;
}

function Totals({ userId, date, type }: { userId: string; date: Date; type: "day" | "week" }) {
  const { getString, language } = useStrings();
  const locale = language === "fr" ? fr : undefined;
  // "Aujourd'hui" / "Cette semaine" only when that's true; otherwise name the day or week.
  const title =
    type === "day"
      ? isToday(date) ? getString("history.today") : format(date, "EEEE d", { locale })
      : isSameDay(startOfWeek(date, { weekStartsOn: 1 }), startOfWeek(new Date(), { weekStartsOn: 1 }))
        ? getString("history.this_week")
        : t("Week of %{d}", { d: format(startOfWeek(date, { weekStartsOn: 1 }), "d MMM", { locale }) });
  const { data, isPending } = useUserVisitStatsByPeriod(userId, date, type);
  const litres = Math.round(((data?.totalMl ?? 0) / 1000) * 10) / 10;
  return (
    <section className={`total total--${type}`}>
      <h2>{title}</h2>
      <dl>
        <div><dt>{getString("history.units").replace(/\s*:\s*$/, "")}{type === "day" ? <UnitsInfo /> : null}</dt><dd>{isPending ? "–" : nf(data?.totalUnits ?? 0)}</dd></div>
        <div><dt>{getString("history.amount").replace(/\s*:\s*$/, "")}</dt><dd>{isPending ? "–" : `${nf(litres, 2)}\u00a0L`}</dd></div>
      </dl>
    </section>
  );
}

function Wellbeing({ date }: { date: Date }) {
  const { getString } = useStrings();
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const key = format(date, "dd/MM/yyyy");
  const { data } = useWellbeing(key);
  const { data: stats } = useUserVisitStatsByPeriod(userId, date, "day");
  const insert = useInsertWellbeing();
  const update = useUpdateWellbeing();
  const busy = insert.isPending || update.isPending;
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["wellbeing", key] });
    queryClient.invalidateQueries({ queryKey: ["wellbeingHistory", userId] });
  };
  const pick = (state: number) => {
    if (busy) return;
    const row: any = { state, user_id: userId, units: stats?.totalUnits || 0, date: key, ...(data && { id: data.id }) };
    (data ? update : insert).mutate(row, { onSuccess: refresh });
  };
  return (
    <section className="feel-box stack-sm">
      <h2 className="feel-title" id="feel">{getString("history.how_did_you_feel_after")}</h2>
      <div className="feel" role="radiogroup" aria-labelledby="feel">
        {WELLBEING_STATES.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={data?.state === s.id} className="feel-btn" onClick={() => pick(s.id)} disabled={busy}>
            <span className="feel-emoji" aria-hidden="true">{s.emoji}</span><span className="feel-label">{t(s.label)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
