import Icon from "./Icon";
import { t } from "./i18n";

/** Where a visit could be hidden: with Ninja mode on, there's nothing to choose. */
export default function NinjaNote() {
  return <p className="ninja-note"><Icon name="ninja" size={20} /> {t("Ninja mode is on. Only you can see this visit.")}</p>;
}
