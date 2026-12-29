/** Add or correct a drink in the catalogue. */
import Icon from "./Icon";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import useStrings from "@/constants/strings";
import { countryName } from "@/helpers/countries";
import { useSelectedCountryQuery, useSelectedDrinkSubTypeQuery, useSelectedDrinkTypeQuery } from "@/api/selected";
import { router, Screen } from "../router";
import FormFoot from "./FormFoot";
import LabelChips from "./LabelChips";
import { labelFits } from "./labels";
import { useDrinkAttributes } from "@/api/attributes/attributes";
import { PickerField, TextField } from "./Field";
import { useDraft } from "./draft";
import { t } from "./i18n";
import { friendlyError } from "./errors";

export type DrinkInput = { name: string; brewery: string; alcohol_percentage: number; type: number; country: number; attributes: number[] };

export default function DrinkForm({ draftKey, drink, title, submitLabel, busy, onSubmit }: { draftKey: string; drink?: any; title: string; submitLabel: string; busy: boolean; onSubmit: (d: DrinkInput) => Promise<void> }) {
  const queryClient = useQueryClient();
  const { language } = useStrings();
  const [d, set, clear] = useDraft(draftKey, () => ({ name: "", brewery: "", abv: "", labels: [] as number[], loaded: false }));
  const { data: country } = useSelectedCountryQuery();
  const { data: type } = useSelectedDrinkTypeQuery();
  const { data: sub } = useSelectedDrinkSubTypeQuery();
  const [error, setError] = useState("");
  const isNew = draftKey === "drink-new";
  useEffect(() => {
    // Once per form, not per page: coming back from a picker keeps what was typed and picked. A new
    // drink starts empty, whatever another form picked before it.
    if (d.loaded || (!drink && !isNew)) return;
    set({ name: drink?.name ?? "", brewery: drink?.brewery ?? "", abv: drink?.alcohol_percentage != null ? String(drink.alcohol_percentage) : "", labels: drink?.attributes ?? [], loaded: true });
    queryClient.setQueryData(["selected", "country"], drink?.country ?? null);
    queryClient.setQueryData(["selected", "drink_type"], drink?.type ?? null);
    queryClient.setQueryData(["selected", "drink_sub_type"], drink?.subtype ?? null);
  }, [drink]);
  const c: any = country, dt: any = type, s: any = sub; // not `t`: that's the translator
  // Only those that suit the type: rice is for beers, natural for wines.
  const { data: all = [] } = useDrinkAttributes();
  const labels = all.filter((a) => labelFits(a.name, dt?.id));
  const subOk = s && (!dt || !s.type?.id || s.type.id === dt.id);
  const reset = () => { clear(); for (const k of ["country", "drink_type", "drink_sub_type"]) queryClient.setQueryData(["selected", k], null); };
  const submit = async () => {
    const abv = Number(d.abv.replace(",", "."));
    if (!d.name.trim()) return setError(t("Enter the drink's name."));
    if (!c) return setError(t("Choose a country."));
    if (!dt) return setError(t("Choose a type."));
    if (!subOk) return setError(t("Choose a subtype."));
    if (d.abv === "" || isNaN(abv) || abv < 0 || abv > 100) return setError(t("Enter the alcohol percentage, from 0 to 100."));
    setError("");
    try {
      await onSubmit({ name: d.name.trim(), brewery: d.brewery.trim(), alcohol_percentage: abv, type: s.id, country: c.id, attributes: all.length ? d.labels.filter((id) => labels.some((a) => a.id === id)) : d.labels });
      reset();
    } catch (e: any) {
      setError(friendlyError(e, t("Couldn't save the drink.")));
    }
  };
  return (
    <form className="page form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <Screen options={{ title, headerTitleAlign: "center", headerRight: isNew ? undefined : () => <span className="topbar-mark"><Icon name="pen" size={20} /></span> }} />
      <TextField label={t("Name")} value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder={t("Drink name")} autoComplete="off" required />
      <TextField label={t("Brewery or producer")} hint={t("Optional")} value={d.brewery} onChange={(e) => set({ brewery: e.target.value })} placeholder={t("Brewery")} autoComplete="off" />
      <PickerField label={t("Country")} value={c?.name ? countryName(c.name, language) : undefined} placeholder={t("Select country")} onClick={() => router.push("/search/countries")} />
      <div className="grid grid--2">
        <PickerField label={t("Type")} value={dt?.name} placeholder={t("Select type")} onClick={() => router.push("/search/drink-types")} />
        {dt ? <PickerField label={t("Subtype")} value={subOk ? s?.name : undefined} placeholder={t("Select subtype")} onClick={() => router.push("/search/drink-subtypes")} /> : null}
      </div>
      <label className="field">
        <span className="field-label">{t("Alcohol")}</span>
        <span className="input-group"><input className="input" inputMode="decimal" value={d.abv} onChange={(e) => set({ abv: e.target.value.replace(/[^0-9.,]/g, "") })} placeholder="5" required /><span className="input-suffix">%</span></span>
      </label>
      {labels.length ? (
        <fieldset className="field">
          <legend className="field-label">{t("Good to know")}</legend>
          <LabelChips items={labels} value={d.labels} onChange={(x) => set({ labels: x })} />
        </fieldset>
      ) : null}
      <FormFoot error={error} label={submitLabel} busy={busy} onCancel={() => { reset(); router.back(); }} />
    </form>
  );
}
