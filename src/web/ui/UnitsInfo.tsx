import { useState } from "react";
import Sheet from "./Sheet";
import Button from "./Button";
import { t } from "./i18n";

/**
 * A small ⓘ next to a units figure. It opens a sheet that says what a unit is,
 * gives the weekly guideline, and that the counts are estimates.
 */
export default function UnitsInfo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="units-info" aria-label={t("What's a unit?")} onClick={() => setOpen(true)}>
        <i className="fa-solid fa-circle-info" aria-hidden="true" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("What's a unit?")}>
        <div className="stack-sm units-sheet">
          <p>{t("Boilà counts in standard drinks: one is 10 g of pure alcohol, about a 25 cl demi of 5% beer, a 10 cl glass of wine or 2.5 cl of pastis.")}</p>
          <p>{t("Santé publique France advises no more than 10 standard drinks a week and no more than 2 a day, with days off.")}</p>
          <p className="small muted">{t("Units are estimates from the size and strength of each drink.")}</p>
          <Button onClick={() => setOpen(false)}>{t("Got it")}</Button>
        </div>
      </Sheet>
    </>
  );
}
