import { Empty } from "../ui/State";
import { ButtonLink } from "../ui/Button";
import { t } from "../ui/i18n";

export default function NotFound() {
  return <div className="page"><Empty title={t("This page doesn't exist")} action={<ButtonLink href="/">{t("Back to Today")}</ButtonLink>}>{t("The link may be old, or the address mistyped.")}</Empty></div>;
}
