import { t } from "./i18n";
/** While the session loads: the app name with its letters bouncing, as in the APK. */
export default function Splash() {
  return (
    <div className="splash" role="status" aria-label={t("Loading")}>
      <span className="splash-word" aria-hidden="true">
        {"Boilà".split("").map((c, i) => <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>{c}</span>)}
      </span>
    </div>
  );
}
