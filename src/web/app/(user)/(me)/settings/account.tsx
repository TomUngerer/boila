import { useEffect, useState } from "react";
import { format } from "date-fns";
import { useMe, useUpdateMe } from "@/api/me";
import { CURRENT_CITIES, LANGUAGES } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { router } from "../../../../router";
import Button from "../../../../ui/Button";
import { SelectField, TextField } from "../../../../ui/Field";
import { Loading } from "../../../../ui/State";
import { toast } from "../../../../ui/toast";
import { t } from "../../../../ui/i18n";

export default function Account() {
  const { getString } = useStrings();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [language, setLanguage] = useState("en");
  const [city, setCity] = useState("mrs");
  useEffect(() => {
    if (!me) return;
    setLanguage((me as any).language || "en");
    setCity((me as any).city || (me as any).current_city || "mrs");
  }, [me]);
  if (!me) return <Loading />;
  const save = () => update.mutate({ updates: { language, city } }, { onSuccess: () => { toast(getString("settings.profile_updated")); router.back(); } });
  return (
    <form className="page stack" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <SelectField label={t("Preferred language")} value={language} onChange={(e) => setLanguage(e.target.value)}>
        {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.flag} {l.label}</option>)}
      </SelectField>
      <SelectField label={t("Current city")} value={city} onChange={(e) => setCity(e.target.value)}>
        {CURRENT_CITIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </SelectField>
      <TextField label={getString("settings.username_label")} value={me.username ?? ""} readOnly hint={t("Usernames can't be changed.")} />
      <TextField label={getString("settings.email_label")} value={(me as any).email ?? ""} readOnly />
      <TextField label={t("Date of birth")} value={me.dob ? format(new Date(me.dob), "d MMMM yyyy") : "–"} readOnly />
      <div className="flow-foot"><Button type="submit" block loading={update.isPending}>{getString("settings.button")}</Button></div>
    </form>
  );
}
