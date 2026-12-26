import { useState } from "react";
import { useMe, useUpdateMe } from "@/api/me";
import { CURRENT_CITIES, LANGUAGES } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { Checkbox, Segmented, SelectField } from "../../../../ui/Field";
import { Loading } from "../../../../ui/State";
import { toast } from "../../../../ui/toast";
import { t } from "../../../../ui/i18n";
import { getTheme, setTheme, type Theme } from "../../../../ui/theme";

/** Theme (this device), language and city (the account): each saves as soon as it changes. */
export default function Preferences() {
  const { getString } = useStrings();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [theme, setThemeState] = useState<Theme>(getTheme);
  if (!me) return <Loading />;
  const m = me as any;
  const save = (updates: { language?: string; city?: string; nearby_alerts?: boolean }) =>
    update.mutate({ updates }, { onSuccess: () => toast(getString("settings.profile_updated")) });
  return (
    <div className="page stack">
      <div className="field">
        <span className="field-label" id="theme-label">{t("Theme")}</span>
        <Segmented<Theme>
          label={t("Theme")}
          value={theme}
          onChange={(v) => { setThemeState(v); setTheme(v); }}
          options={[{ value: "system", label: t("System") }, { value: "light", label: t("Light") }, { value: "dark", label: t("Dark") }]}
        />
      </div>
      <SelectField label={t("Preferred language")} value={m.language || "en"} onChange={(e) => save({ language: e.target.value })}>
        {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.flag} {l.label}</option>)}
      </SelectField>
      <SelectField label={t("Current city")} value={m.city || m.current_city || "mrs"} onChange={(e) => save({ city: e.target.value })}>
        {CURRENT_CITIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
      </SelectField>
      <Checkbox
        label={t("Buddies drinking near me")}
        checked={m.nearbyAlerts !== false}
        onChange={(on) => save({ nearby_alerts: on })}
        hint={t("A notification when a buddy logs a drink within 1.5 km of you. Uses your location while the app is open.")}
      />
    </div>
  );
}
