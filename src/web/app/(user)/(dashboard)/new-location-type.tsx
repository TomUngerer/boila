import { useState } from "react";
import { useInsertLocationType } from "@/api/locations/location_type";
import { router } from "../../../router";
import Button from "../../../ui/Button";
import { TextField } from "../../../ui/Field";
import { t } from "../../../ui/i18n";
import { friendlyError } from "../../../ui/errors";

export default function NewLocationType() {
  const [name, setName] = useState("");
  const [nameFr, setNameFr] = useState("");
  const [error, setError] = useState("");
  const insert = useInsertLocationType();
  const submit = () => {
    if (!name.trim()) return setError("Enter the English name.");
    if (!nameFr.trim()) return setError("Enter the French name.");
    insert.mutate({ name: name.trim(), name_fr: nameFr.trim() } as any, { onSuccess: () => router.back(), onError: (e: any) => setError(friendlyError(e, t("Couldn't add it."))) });
  };
  return (
    <form className="page flow" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h1 className="flow-title">{t("New place type")}</h1>
      <TextField label={t("Name (English)")} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Wine bar")} required />
      <TextField label={t("Name (French)")} value={nameFr} onChange={(e) => setNameFr(e.target.value)} placeholder="Bar à vin" required />
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <div className="flow-foot"><Button type="submit" block loading={insert.isPending}>{t("Add place type")}</Button></div>
    </form>
  );
}
