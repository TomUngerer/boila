import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useMe } from "@/api/me";
import useStrings from "@/constants/strings";
import { MenuGroup, MenuRow } from "../../../../ui/Menu";
import DeleteAccount from "../../../../ui/DeleteAccount";
import { Loading } from "../../../../ui/State";
import { t } from "../../../../ui/i18n";

/** The account's fixed details; language is in Preferences. */
export default function Account() {
  const { getString, language } = useStrings();
  const { data: me } = useMe();
  if (!me) return <Loading />;
  return (
    <div className="page stack menu-page slab">
      <MenuGroup title={t("Account")} note={t("Usernames can't be changed.")}>
        <MenuRow icon="at" label={getString("settings.username_label")} value={me.username ?? ""} />
        <MenuRow icon="envelope" label={getString("settings.email_label")} value={(me as any).email ?? ""} />
        <MenuRow icon="cake-candles" label={t("Date of birth")} value={me.dob ? format(new Date(me.dob), "d MMMM yyyy", language === "fr" ? { locale: fr } : undefined) : "–"} />
      </MenuGroup>
      <MenuGroup>
        <MenuRow href="/settings/preferences" icon="sliders" label={t("Preferences")} sub={t("Theme and language")} />
      </MenuGroup>
      <DeleteAccount />
    </div>
  );
}
