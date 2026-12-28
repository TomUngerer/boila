import { t } from "../../../../ui/i18n";
export default function Terms() {
  return (
    <div className="page prose"><div className="prose-block">
      <p>{t("Boilà is for adults of legal drinking age. Unit counts are estimates, not medical advice. Drink responsibly.")}</p>
      <p className="notice">{t("The full terms and conditions haven't been written yet.")}</p>
    </div></div>
  );
}
