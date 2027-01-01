import { useCanEdit } from "../../../../ui/editing";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDrink, useDrinkList } from "@/api/drinks";
import { useUserVisitCurrent } from "@/api/visits";
import { useSelectedDrinkQuery } from "@/api/selected";
import { calculateUnits } from "@/helpers/calculateUnits";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router } from "../../../../router";
import BigButton from "../../../../ui/BigButton";
import Step from "../../../../ui/Step";
import Steps from "../../../../ui/Steps";
import { rollAway } from "../../../../ui/circle";
import { t, nf, unitWord } from "../../../../ui/i18n";
import { fmtSize, kindOf, lastMl, plainMl, rememberMl } from "../../../../ui/drinkSizes";
import { DrinkPicker } from "../../../../ui/pickers";
import NightLimit from "../../../../ui/NightLimit";
import { drinkName } from "../../../../ui/plain";
import SizeButtons from "../../../../ui/SizeButtons";

import { useLogDrink } from "../../../../ui/useLogDrink";

/** Step 3: what you're drinking, and how much. */
export default function AddDrink() {
  const { userId } = useAuth();
  const canEdit = useCanEdit();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: selected } = useSelectedDrinkQuery();
  const drinkId = selected?.id ?? null;
  const { data: full } = useDrink(drinkId);
  const { data: all } = useDrinkList();
  // The list has it already: its sizes show at once, and with no signal.
  const drink: any = full ?? (all as any[] | undefined)?.find((d) => Number(d.id) === Number(drinkId));
  const { data: current, isPending: loadingVisit } = useUserVisitCurrent(userId);
  const { log, isPending } = useLogDrink();
  // The size picked for this drink, kept while you look at another step ("selected" data lasts as long as the flow).
  const kept = queryClient.getQueryData<{ drinkId: any; ml: string }>(["selected", "size"]);
  const keptMl = kept && kept.drinkId === drinkId ? kept.ml : "";
  const [ml, setMl] = useState(keptMl);
  const [touched, setTouched] = useState(!!keptMl);
  // Start on the size you last had of this drink or, once we know it, of its kind, until you pick one.
  const kind = drink ? kindOf(drink) : null;
  const visitLast = (current?.drinks ?? []).filter((d: any) => Number(d.drink_id) === Number(drinkId)).at(-1)?.ml;
  useEffect(() => { if (!touched) setMl(kind ? String(visitLast || lastMl(drinkId, kind) || plainMl(drink)) : ""); }, [drinkId, touched, visitLast, kind, drink?.plain]);
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abv = Number(drink?.alcohol_percentage ?? 0);
  const units = calculateUnits(Number(ml), abv);
  const setSize = (v: string) => { setTouched(true); setMl(v); setError(null); queryClient.setQueryData(["selected", "size"], { drinkId, ml: v }); };

  const submit = () => {
    if (!current?.id || !current.location?.id || !drinkId) return;
    if (Number(ml) < 10 || Number(ml) > 3000) return setError(t("Enter a size between 10 and 3000 ml."));
    if (kind) rememberMl(drinkId, kind, ml);
    log(current, { id: drinkId, name: drinkName(drink ?? selected) }, ml, { onLogged: () => { queryClient.setQueryData(["selected", "size"], null); rollAway(() => router.home(true)); } });
  };

  if (!loadingVisit && !current?.id) {
    return (
      <Step title={t("No visit in progress")} steps={<Steps at={2} />} cancel>
        <p className="step-note">{t("Check in at a bar first, then add your drink.")}</p>
        <BigButton onClick={() => router.replace("/check-in/place")}>{t("Check in")}</BigButton>
      </Step>
    );
  }

  // Another drink has its own size.
  const pick = (d: { id: any; name: string }) => {
    queryClient.setQueryData(["selected", "drink"], d);
    setChanging(false);
    if (Number(d.id) !== Number(drinkId)) { setTouched(false); setMl(""); setError(null); }
  };
  if (!drinkId || changing) {
    return (
      <Step title={getString("home.actions.drink.title")} steps={<Steps at={2} />} cancel back={drinkId ? () => setChanging(false) : undefined} list>
        <DrinkPicker inStep location={current?.location} onPick={pick} />
        {canEdit ? <p className="step-note">{getString("home.actions.drink.not_in_the_list")} <Link href="/drinks/new">{getString("home.actions.drink.add_it")}</Link></p> : null}
      </Step>
    );
  }

  return (
    <Step
      title={getString("home.actions.drink.title")}
      steps={<Steps at={2} ml={Number(ml)} />}
      back={() => queryClient.setQueryData(["selected", "drink"], null)}
      foot={<BigButton loading={isPending} disabled={!(Number(ml) > 0)} onClick={submit}>{getString("home.actions.drink.submit")}</BigButton>}
    >
      <p className="today-amount" aria-live="polite">{Number(ml) > 0 ? <>{fmtSize(Number(ml))} <span aria-hidden="true">•</span> <span className="muted">{nf(units)} {unitWord(units)}</span></> : <span className="muted">{t("How much?")}</span>}</p>
      <BigButton tone="tint" onClick={() => setChanging(true)} sub={abv ? `${nf(abv)} % · ${t("change")}` : t("change")}>{drinkName(drink ?? selected)}</BigButton>

      <SizeButtons kind={kind} ml={Number(ml)} onPick={(n) => setSize(String(n))} label={getString("home.actions.drink.size_label")} />

      <label className="pour-other">
        <span>{t("Other size")}</span>
        <input className="input" inputMode="numeric" pattern="[0-9]*" placeholder="0" value={ml} aria-invalid={error ? true : undefined}
          name="ml" maxLength={4} onChange={(e) => setSize(e.target.value.replace(/[^0-9]/g, ""))} />
        <span>ml</span>
      </label>
      <NightLimit next={units} picked />
      {error ? <p className="field-error" role="alert">{error}</p> : null}
    </Step>
  );
}
