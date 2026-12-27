import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDrink } from "@/api/drinks";
import { useUserVisitCurrent } from "@/api/visits";
import { useSelectedDrinkQuery } from "@/api/selected";
import { calculateUnits } from "@/helpers/calculateUnits";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router } from "../../../router";
import BigButton from "../../../ui/BigButton";
import Step from "../../../ui/Step";
import Steps from "../../../ui/Steps";
import { haptic } from "../../../ui/haptics";
import { t, nf } from "../../../ui/i18n";
import { drinkIcon } from "../../../ui/drinkIcon";

/** "25 cl" for glasses and up, "2 cl" for spirits: how French bars say it. */
const fmtSize = (ml: number) => `${nf(ml / 10)} cl`;
import { useLogDrink } from "../../../ui/useLogDrink";

const LAST_ML = "boila:last-ml";
const lastMl = (drinkId: any) => { try { const m = JSON.parse(localStorage.getItem(LAST_ML) ?? "{}"); return m[drinkId] ?? m._ ?? ""; } catch { return ""; } };
const rememberMl = (drinkId: any, ml: string) => { try { const m = JSON.parse(localStorage.getItem(LAST_ML) ?? "{}"); localStorage.setItem(LAST_ML, JSON.stringify({ ...m, [drinkId]: ml, _: ml })); } catch {} };

type Size = { ml: number; label: string; icon: string; scale?: number };
/** The sizes French bars pour, by kind of drink. */
const SIZES: Record<"beer" | "wine" | "spirit", Size[]> = {
  beer: [
    { ml: 125, label: "Galopin", icon: "/assets/images/quickadd-half.svg", scale: 0.75 },
    { ml: 250, label: "Demi", icon: "/assets/images/quickadd-half.svg" },
    { ml: 330, label: "Bottle", icon: "/assets/images/quickadd-bottle.svg" },
    { ml: 500, label: "Pint", icon: "/assets/images/quickadd-pint.svg" },
  ],
  wine: [
    { ml: 120, label: "Glass", icon: "/assets/images/quickadd-wine-glass.svg" },
    { ml: 250, label: "Small jug", icon: "/assets/images/wine-bottle.svg", scale: 0.7 },
    { ml: 500, label: "Jug", icon: "/assets/images/wine-bottle.svg", scale: 0.85 },
    { ml: 750, label: "Bottle", icon: "/assets/images/wine-bottle.svg" },
  ],
  spirit: [
    { ml: 20, label: "Single", icon: "/assets/images/quickadd-schooner.svg", scale: 0.55 },
    { ml: 40, label: "Double", icon: "/assets/images/quickadd-schooner.svg", scale: 0.75 },
    { ml: 60, label: "Triple", icon: "/assets/images/quickadd-schooner.svg", scale: 0.9 },
  ],
};
const kindOf = (drink: any): keyof typeof SIZES => {
  const icon = drinkIcon(drink);
  return icon === "wine-glass-full" ? "wine" : icon === "glass-full" ? "spirit" : "beer";
};

/** Step 3: what you're drinking, and how much. */
export default function AddDrink() {
  const { userId } = useAuth();
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { data: selected } = useSelectedDrinkQuery();
  const drinkId = selected?.id ?? null;
  const { data: drink } = useDrink(drinkId);
  const { data: current, isPending: loadingVisit } = useUserVisitCurrent(userId);
  const { log, isPending } = useLogDrink();
  // The size picked for this drink, kept while you look at another step ("selected" data lasts as long as the flow).
  const kept = queryClient.getQueryData<{ drinkId: any; ml: string }>(["selected", "size"]);
  const keptMl = kept && kept.drinkId === drinkId ? kept.ml : "";
  const [ml, setMl] = useState(keptMl);
  const [touched, setTouched] = useState(!!keptMl);
  // Start on the size you last had of this drink (or of anything), until you pick one.
  // With nothing remembered on this phone, start on the size of the visit's last drink.
  const visitLast = (current?.drinks ?? []).at(-1)?.ml;
  useEffect(() => { if (!touched) setMl(String(lastMl(drinkId ?? "_") || visitLast || "")); }, [drinkId, touched, visitLast]);
  const [error, setError] = useState<string | null>(null);

  const abv = Number(drink?.alcohol_percentage ?? 0);
  const units = calculateUnits(Number(ml), abv);
  const setSize = (v: string) => { setTouched(true); setMl(v); setError(null); queryClient.setQueryData(["selected", "size"], { drinkId, ml: v }); };

  const submit = () => {
    if (!current?.id || !current.location?.id || !drinkId) return;
    if (Number(ml) < 10 || Number(ml) > 3000) return setError(t("Enter a size between 10 and 3000 ml."));
    rememberMl(drinkId, ml);
    log(current, { id: drinkId, name: drink?.name ?? selected?.name }, ml, { onLogged: () => { queryClient.setQueryData(["selected", "size"], null); router.replace("/"); } });
  };

  if (!loadingVisit && !current?.id) {
    return (
      <Step title={t("No visit in progress")} steps={<Steps at={2} />} cancel>
        <p className="step-note">{t("Check in at a bar first, then add your drink.")}</p>
        <BigButton onClick={() => router.replace("/add-location")}>{t("Check in")}</BigButton>
      </Step>
    );
  }

  const pick = () => router.push("/searchDrinks");
  if (!drinkId) {
    return (
      <Step title={getString("home.actions.drink.title")} steps={<Steps at={2} />} cancel>
        <BigButton onClick={pick}>{getString("home.actions.drink.drink_placeholder")}</BigButton>
        <p className="step-note">{getString("home.actions.drink.not_in_the_list")} <Link href="/drinks/new">{getString("home.actions.drink.add_it")}</Link></p>
      </Step>
    );
  }

  return (
    <Step
      title={getString("home.actions.drink.title")}
      steps={<Steps at={2} ml={Number(ml)} />}
      cancel
      foot={<BigButton loading={isPending} disabled={!(Number(ml) > 0)} onClick={submit}>{getString("home.actions.drink.submit")}</BigButton>}
    >
      <p className="today-amount" aria-live="polite">{Number(ml) > 0 ? <>{fmtSize(Number(ml))} <span aria-hidden="true">•</span> <span className="muted">{nf(units)} {t("units")}</span></> : <span className="muted">{t("How much?")}</span>}</p>
      <BigButton tone="tint" onClick={pick} sub={abv ? `${nf(abv)} % · ${t("change")}` : t("change")}>{drink?.name ?? selected?.name}</BigButton>

      <fieldset className="pours">
        <legend className="sr-only">{getString("home.actions.drink.size_label")}</legend>
        {SIZES[kindOf(drink)].map((s) => (
          <button key={s.ml} type="button" className="big pour" data-tone="paper" aria-pressed={Number(ml) === s.ml} onClick={() => { haptic(); setSize(String(s.ml)); }}>
            <img src={s.icon} alt="" width={36} height={36} style={s.scale ? { transform: `scale(${s.scale})` } : undefined} />
            <span>{t(s.label)}</span>
            <small>{fmtSize(s.ml)}</small>
          </button>
        ))}
      </fieldset>

      <label className="pour-other">
        <span>{t("Other size")}</span>
        <input className="input" inputMode="numeric" pattern="[0-9]*" placeholder="0" value={ml} aria-invalid={error ? true : undefined}
          name="ml" maxLength={4} onChange={(e) => setSize(e.target.value.replace(/[^0-9]/g, ""))} />
        <span>ml</span>
      </label>
      {error ? <p className="field-error" role="alert">{error}</p> : null}
    </Step>
  );
}
