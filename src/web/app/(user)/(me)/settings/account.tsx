import { format } from "date-fns";
import { useMe } from "@/api/me";
import useStrings from "@/constants/strings";
import { Link } from "../../../../router";
import { TextField } from "../../../../ui/Field";
import { Loading } from "../../../../ui/State";
import { t } from "../../../../ui/i18n";

/** The account's fixed details; language and city are in Preferences. */
export default function Account() {
  const { getString } = useStrings();
  const { data: me } = useMe();
  if (!me) return <Loading />;
  return (
    <div className="page stack">
      <TextField label={getString("settings.username_label")} value={me.username ?? ""} readOnly hint={t("Usernames can't be changed.")} />
      <TextField label={getString("settings.email_label")} value={(me as any).email ?? ""} readOnly />
      <TextField label={t("Date of birth")} value={me.dob ? format(new Date(me.dob), "d MMMM yyyy") : "–"} readOnly />
      <p className="small muted">{t("Language and city are in")} <Link href="/settings/preferences" className="link">{t("Preferences")}</Link>.</p>
    </div>
  );
}
