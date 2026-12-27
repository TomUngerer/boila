import Logo, { Wordmark } from "./Logo";
import { t } from "./i18n";

/** While the session loads: the logo, with a wave of light across its word. */
export default function Splash() {
  return (
    <div className="splash" role="status" aria-label={t("Loading")}>
      <Logo size={112} />
      <span className="splash-word" aria-hidden="true"><Wordmark height={44} /></span>
    </div>
  );
}
