import { useState } from "react";
import { useMe, useUpdateMe } from "@/api/me";
import { ACCOUNT_LANGUAGES } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { Segmented } from "../../../../ui/Field";
import Flag from "../../../../ui/Flag";
import { MenuSelect } from "../../../../ui/Picks";
import { MenuGroup, MenuRow, MenuSwitch } from "../../../../ui/Menu";
import { AlertsSetting } from "../../../../ui/PhoneAlerts";
import { Loading } from "../../../../ui/State";
import { toast } from "../../../../ui/toast";
import { t } from "../../../../ui/i18n";
import { beerOn, isPhone, saveBeer } from "../../../../ui/beerTest";
import { saveGlass } from "../../../../ui/drink/glasses";
import { useTilt } from "../../../../ui/useTilt";
import { getTheme, setTheme, type Theme } from "../../../../ui/theme";

/** Theme (this device), language (the account): each saves as soon as it changes. */
export default function Preferences() {
  const { getString } = useStrings();
  const { data: me } = useMe();
  const update = useUpdateMe();
  const [theme, setThemeState] = useState<Theme>(getTheme);
  const [beer, setBeer] = useState(beerOn);
  const tilts = useTilt();
  if (!me) return <Loading />;
  const m = me as any;
  const save = (updates: { language?: string; nearby_alerts?: boolean }) =>
    // Not mutate's onSuccess: a new language redraws every screen, and this one is gone before it would run.
    update.mutateAsync({ updates }).then(() => toast(ACCOUNT_LANGUAGES.find((l) => l.value === updates.language)?.saved ?? getString("settings.profile_updated")), () => {});
  return (
    <div className="page stack menu-page slab">
      <MenuGroup title={t("Appearance")}>
        <MenuRow icon="circle-half-stroke" label={t("Theme")} control={
          <Segmented<Theme>
            label={t("Theme")}
            value={theme}
            onChange={(v) => { setThemeState(v); setTheme(v); }}
            options={[{ value: "light", label: t("Light") }, { value: "dark", label: t("Dark") }, { value: "system", label: t("System") }]}
          />
        } />
        {/* Only where there can be any: a phone that says how it's held. */}
        {isPhone() && tilts ? <MenuSwitch icon="beer-glass-full" label={t("Beer behind Today")} sub={t("It moves when you tilt your phone")} checked={beer} onChange={(on) => { setBeer(on); saveBeer(on); }} /> : null}
      </MenuGroup>
      <MenuGroup title={t("Language")}>
        <MenuSelect icon="language" label={t("Preferred language")} value={m.language || "en"} onChange={(language) => { if (language === "mrs" && m.language !== "mrs") saveGlass("pastis"); save({ language }); }} options={ACCOUNT_LANGUAGES.map((l) => ({ value: l.value, label: <><Flag of={l.value} /> {l.label}</> }))} />
      </MenuGroup>
      <AlertsSetting />
      <MenuGroup title={t("Notifications")} note={t("Get a notification when a mate logs a drink within 1.5 km. Your location is used while the app is open.")}>
        <MenuSwitch icon="location-dot" label={t("Mates drinking near me")} checked={m.nearbyAlerts !== false} onChange={(on) => save({ nearby_alerts: on })} />
      </MenuGroup>
    </div>
  );
}
