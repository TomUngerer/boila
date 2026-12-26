import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useInsertDrinkSubtype } from "@/api/drinks/drink_type";
import { useSelectedDrinkTypeQuery } from "@/api/selected";
import { router } from "../../../router";
import Button from "../../../ui/Button";
import { PickerField, TextField } from "../../../ui/Field";
import { useDraft } from "../../../ui/draft";
import { t } from "../../../ui/i18n";
import { friendlyError } from "../../../ui/errors";

export default function NewDrinkSubtype() {
  const queryClient = useQueryClient();
  const { data: type } = useSelectedDrinkTypeQuery();
  const [d, set, clear] = useDraft("new-subtype", () => ({ name: "", nameFr: "" }));
  const insert = useInsertDrinkSubtype();
  const [error, setError] = useState("");
  const ty: any = type;
  const submit = () => {
    if (!d.name.trim()) return setError("Enter the English name.");
    if (!d.nameFr.trim()) return setError("Enter the French name.");
    if (!t) return setError("Choose the drink type.");
    insert.mutate({ name: d.name.trim(), name_fr: d.nameFr.trim(), drink_type: ty.id } as any, {
      onSuccess: (r: any) => { queryClient.setQueryData(["selected", "drink_sub_type"], { id: r?.id, name: r?.name ?? d.name.trim(), type: { id: ty.id } }); clear(); router.back(); },
      onError: (e: any) => setError(friendlyError(e, t("Couldn't add it."))),
    });
  };
  return (
    <form className="page flow" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h1 className="flow-title">{t("New drink subtype")}</h1>
      <PickerField label={t("Type")} value={ty?.name} placeholder={t("Select type")} onClick={() => router.push("/searchDrinkTypes")} />
      <TextField label={t("Name (English)")} value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="IPA" required />
      <TextField label={t("Name (French)")} value={d.nameFr} onChange={(e) => set({ nameFr: e.target.value })} placeholder="IPA" required />
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <div className="flow-foot"><Button type="submit" block loading={insert.isPending}>{t("Add subtype")}</Button></div>
    </form>
  );
}
