import { useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "../router";
import BigButton from "./BigButton";
import { fmtSize } from "./drinkSizes";
import { t } from "./i18n";
import { setChecked } from "./nightChecked";
import { drinkName } from "./plain";
import PlainDrinks from "./PlainDrinks";
import { placeName } from "./placePage";
import PressButton from "./PressButton";
import { useLogDrink } from "./useLogDrink";
import { pickVisit } from "./visitDraft";

const time = (x: string | number) => +new Date(x);

/**
 * The morning after, before how you feel: what you logged, and one tap for what you forgot. Goes first because the
 * mood is saved with that night's units. Tapping a drink corrects it, or gives it its real name.
 */
export default function NightCheck({ night, visits, onDone }: { night: string; visits: any[]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const { log, isPending } = useLogDrink();
  const bars = [...visits].sort((a, b) => time(a.timestamp) - time(b.timestamp));
  // A forgotten one is usually at the end: the last bar, until you say another.
  const [picked, setPicked] = useState<string | null>(null);
  const at = bars.find((v) => v.id === picked) ?? bars[bars.length - 1];
  // Been back to one: only the last time there.
  const places = bars.filter((v, i) => !bars.slice(i + 1).some((x) => x.location?.id === v.location?.id));
  const several = places.length > 1;
  const inOrder = (v: any) => [...(v.drinks ?? [])].sort((a: any, b: any) => time(a.timestamp) - time(b.timestamp));
  const none = bars.every((v) => !v.drinks?.length);

  const add = (d: { id: number; name: string; ml: number }) => {
    // Nobody remembers when: just after the last one there.
    const last = Math.max(time(at.timestamp), ...(at.drinks ?? []).map((x: any) => time(x.timestamp)));
    log(at, d, d.ml, { at: Math.min(last + 60_000, time(at.expires) - 60_000, Date.now()), label: t("Added to last night") });
  };
  const correct = (v: any, d: any) => {
    pickVisit(queryClient, v, d);
    router.push({ pathname: "/visits/drink", params: { edit: d.id, visit: v.id } });
  };
  return (
    <section className="morning-card night-check" aria-labelledby="night-check">
      <h2 className="feel-title" id="night-check">{t("Missing a drink?")}</h2>
      <p className="muted small">{t(none ? "You didn't log anything last night." : "Here's what you logged last night. Tap one to correct it.")}</p>
      {bars.map((v) => (
        <div key={v.id} className="night-bar">
          <h3>{v.location ? placeName(v.location) : t("Somewhere")}</h3>
          {v.drinks?.length ? (
            <ul>
              {inOrder(v).map((d: any) => (
                <li key={d.id}>
                  <PressButton className="night-drink" onClick={() => correct(v, d)}>
                    <time>{format(new Date(d.timestamp), "HH:mm")}</time><span>{drinkName(d)}</span><small>{fmtSize(d.ml)}</small>
                  </PressButton>
                </li>
              ))}
            </ul>
          ) : <p className="muted small">{t("No drinks logged.")}</p>}
        </div>
      ))}
      {several ? (
        <div className="night-where" role="group" aria-label={t("Add it at")}>
          <p className="muted small" aria-hidden="true">{t("Add it at")}</p>
          <div>{places.map((v) => <button key={v.id} type="button" className="night-chip" aria-pressed={v.id === at.id} onClick={() => setPicked(v.id)}>{v.location ? placeName(v.location) : t("Somewhere")}</button>)}</div>
        </div>
      ) : null}
      <PlainDrinks sizes disabled={isPending} onPick={add} />
      <BigButton onClick={() => { setChecked(night); onDone(); }}>{t("That's everything")}</BigButton>
    </section>
  );
}
