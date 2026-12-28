import { useState } from "react";
import { useMe, useUpdateMe } from "@/api/me";
import { LANGUAGES } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { Segmented } from "../../../../ui/Field";
import { MenuSelect } from "../../../../ui/Picks";
import { MenuGroup, MenuRow, MenuSwitch } from "../../../../ui/Menu";
import { AlertsSetting } from "../../../../ui/PhoneAlerts";
import { Loading } from "../../../../ui/State";
import { toast } from "../../../../ui/toast";
import { t } from "../../../../ui/i18n";
import { getTheme, setTheme, type Theme } from "../../../../ui/theme";

/** Theme (this device), language (the account): each saves as soon as it changes. */
export default function Preferences() {
  const { getString } = useStrings();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [theme, setThemeState] = useState<Theme>(getTheme);
  if (!me) return <Loading />;
  const m = me as any;
  const lang = LANGUAGES.find((l) => l.value === (m.language || "en"));
  const save = (updates: { language?: string; nearby_alerts?: boolean }) =>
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
      <MenuGroup title={t("Language")}>
        <MenuSelect icon="language" label={t("Preferred language")} value={m.language || "en"} onChange={(language) => save({ language })} options={LANGUAGES.map((l) => ({ value: l.value, label: `${l.flag} ${l.label}` }))} />
      </MenuGroup>
      <AlertsSetting />
      <MenuGroup title={t("Notifications")} note={t("A notification when a buddy logs a drink within 1.5 km of you. Uses your location while the app is open.")}>
        <MenuSwitch icon="location-dot" label={t("Buddies drinking near me")} checked={m.nearbyAlerts !== false} onChange={(on) => save({ nearby_alerts: on })} />
      </MenuGroup>
    </div>
  );
}
