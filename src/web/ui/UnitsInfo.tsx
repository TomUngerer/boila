import { useState } from "react";
import Sheet from "./Sheet";
import Button from "./Button";
import { t } from "./i18n";

/**
 * "What's a unit?", under the units calculator. It opens a sheet that says what a unit is,
 * gives the weekly guideline, and that the counts are estimates.
 */
export default function UnitsInfo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="units-info" onClick={() => setOpen(true)}>{t("What's a unit?")}</button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("What's a unit?")}>
        <div className="stack-sm units-sheet">
          <p>{t("Boilà counts alcohol in units: one unit is about 10 g of pure alcohol. That's roughly a 25 cl half-pint of 5% beer, a 10 cl glass of wine or 2.5 cl of pastis.")}</p>
          <p>{t("Santé publique France advises no more than 10 standard drinks a week and no more than 2 a day, with days off.")}</p>
          <p className="small muted">{t("Units are estimates based on the size and strength of each drink.")}</p>
          <Button press={() => setOpen(false)}>{t("Got it")}</Button>
        </div>
      </Sheet>
    </>
  );
}
