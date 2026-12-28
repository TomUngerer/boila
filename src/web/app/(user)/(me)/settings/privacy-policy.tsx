import { t } from "../../../../ui/i18n";
export default function PrivacyPolicy() {
  return (
    <div className="page prose"><div className="prose-block">
      <p>{t("Boilà keeps your profile, check-ins and drinks so it can show your nights out back to you and to the friends you choose.")}</p>
      <p>{t("Private visits are only shown to you. You can delete any visit from the Calendar.")}</p>
      <p className="notice">{t("The full privacy policy hasn't been written yet.")}</p>
    </div></div>
  );
}
