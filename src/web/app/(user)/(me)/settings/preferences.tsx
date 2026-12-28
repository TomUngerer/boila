import { useState } from "react";
import { useMe, useUpdateMe } from "@/api/me";
import { CURRENT_CITIES, LANGUAGES } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { Segmented } from "../../../../ui/Field";
import { MenuGroup, MenuRow, MenuSelect, MenuSwitch } from "../../../../ui/Menu";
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
  const lang = LANGUAGES.find((l) => l.value === (m.language || "en"));
  const city = CURRENT_CITIES.find((c) => c.value === (m.city || m.current_city || "mrs"));
  const save = (updates: { language?: string; city?: string; nearby_alerts?: boolean }) =>
    update.mutate({ updates }, { onSuccess: () => toast(getString("settings.profile_updated")) });
  return (
    <div className="page stack menu-page slab">
      <MenuGroup title={t("Appearance")}>
        <MenuRow icon="circle-half-stroke" label={t("Theme")} control={
          <Segmented<Theme>
            label={t("Theme")}
            value={theme}
            onChange={(v) => { setThemeState(v); setTheme(v); }}
            options={[{ value: "system", label: t("System") }, { value: "light", label: t("Light") }, { value: "dark", label: t("Dark") }]}
          />
        } />
      </MenuGroup>
      <MenuGroup title={t("Language and city")}>
        <MenuSelect icon="language" label={t("Preferred language")} display={lang?.label} value={m.language || "en"} onChange={(e) => save({ language: e.target.value })}>
          {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.flag} {l.label}</option>)}
        </MenuSelect>
        <MenuSelect icon="city" label={t("Current city")} display={city?.label} value={m.city || m.current_city || "mrs"} onChange={(e) => save({ city: e.target.value })}>
          {CURRENT_CITIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </MenuSelect>
      </MenuGroup>
      <MenuGroup title={t("Notifications")} note={t("A notification when a buddy logs a drink within 1.5 km of you. Uses your location while the app is open.")}>
        <MenuSwitch icon="location-dot" label={t("Buddies drinking near me")} checked={m.nearbyAlerts !== false} onChange={(on) => save({ nearby_alerts: on })} />
      </MenuGroup>
    </div>
  );
}
