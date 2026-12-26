import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDrink } from "@/api/drinks";
import { useUserVisitCurrent } from "@/api/visits";
import { useSelectedDrinkQuery } from "@/api/selected";
import { calculateUnits } from "@/helpers/calculateUnits";
import { useAuth } from "@/providers/AuthProvider";
import useStrings from "@/constants/strings";
import { Link, router } from "../../../router";
import Button from "../../../ui/Button";
import { PickerField } from "../../../ui/Field";
import { BeerGlass } from "../../../ui/drink/BeerAmount";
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
  const [ml, setMl] = useState("");
  const [touched, setTouched] = useState(false);
  // Start on the size you last had of this drink (or of anything), until you pick one.
  // With nothing remembered on this phone, start on the size of the visit's last drink.
  const visitLast = (current?.drinks ?? []).at(-1)?.ml;
  useEffect(() => { if (!touched) setMl(String(lastMl(drinkId ?? "_") || visitLast || "")); }, [drinkId, touched, visitLast]);
  const [error, setError] = useState<{ drink?: string; size?: string }>({});

  const abv = drink?.alcohol_percentage ?? 0;
  const units = calculateUnits(Number(ml), Number(abv));
  useEffect(() => setError({}), [drinkId]);

  const submit = () => {
    if (!current?.id || !current.location?.id) return;
    const e: typeof error = {};
    if (!drinkId) e.drink = getString("home.actions.drink.drink_error");
    if (!(Number(ml) > 0)) e.size = getString("home.actions.drink.size_error");
    else if (Number(ml) < 10 || Number(ml) > 3000) e.size = t("Enter a size between 10 and 3000 ml.");
    setError(e);
    if (e.drink || e.size) return;
    rememberMl(drinkId, ml);
    log(current, { id: drinkId, name: drink?.name ?? selected?.name }, ml, { onLogged: () => router.replace("/") });
  };

  if (!loadingVisit && !current?.id) {
    return (
      <div className="page flow">
        <h1 className="flow-title">{t("No visit in progress")}</h1>
        <p className="center">{t("Check in at a bar first, then add your drink.")}</p>
        <div className="flow-foot"><Button block onClick={() => router.replace("/add-location")}>{t("Check in")}</Button></div>
      </div>
    );
  }

  return (
    <div className="page flow">
      <h1 className="flow-title">{getString("home.actions.drink.title")}</h1>
      <div className="center" style={{ display: "flex", justifyContent: "center" }}><BeerGlass ml={Number(ml)} size={80} bg /></div>

      <div className="stack-sm">
        <PickerField
          label={getString("home.actions.drink.drink_label")}
          value={drink?.name ?? selected?.name}
          placeholder={getString("home.actions.drink.drink_placeholder")}
          onClick={() => router.push("/searchDrinks")}
          error={error.drink}
        />
        <p>{getString("home.actions.drink.not_in_the_list")} <Link href="/drinks/new" className="link">{getString("home.actions.drink.add_it")}</Link></p>
      </div>

      <fieldset className="sizes">
        <legend className="field-label">{getString("home.actions.drink.size_label")}</legend>
        <div className="sizes-grid">
          {SIZES[kindOf(drink)].map((s) => (
            <button key={s.ml} type="button" className="size" aria-pressed={Number(ml) === s.ml} onClick={() => { haptic(); setTouched(true); setMl(String(s.ml)); setError((x) => ({ ...x, size: undefined })); }}>
              <span className="size-icon"><img src={s.icon} alt="" width={40} height={40} style={s.scale ? { transform: `scale(${s.scale})` } : undefined} /></span>
              <span className="bold">{t(s.label)}</span>
              <span className="small muted">{fmtSize(s.ml)}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="drink-numbers">
        <label className="field">
          <span className="field-label">{t("Other size")}</span>
          <span className="input-group">
            <input className="input input--big" inputMode="numeric" pattern="[0-9]*" placeholder="0" value={ml} aria-invalid={error.size ? true : undefined}
              name="ml" maxLength={4} onChange={(e) => { setTouched(true); setMl(e.target.value.replace(/[^0-9]/g, "")); setError((x) => ({ ...x, size: undefined })); }} />
            <span className="input-suffix">ml</span>
          </span>
        </label>
        <div className="field">
          <span className="field-label">{getString("home.actions.drink.abv_label")}</span>
          <output className="input input--big input--static">{abv ? nf(Number(abv)) : "–"}<span className="input-suffix">%</span></output>
        </div>
      </div>
      {error.size ? <p className="field-error" role="alert">{error.size}</p> : null}

      <div className="flow-foot">
        <p className="center">{getString("home.actions.drink.total_units")} <b>{nf(units)}</b></p>
        <Button block loading={isPending} disabled={!(Number(ml) > 0)} onClick={submit}>{getString("home.actions.drink.submit")}</Button>
      </div>
    </div>
  );
}
