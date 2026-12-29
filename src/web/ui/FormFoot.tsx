import type { ReactNode } from "react";
import { router } from "../router";
import BigButton from "./BigButton";
import { t } from "./i18n";

/** The bar at the bottom of a form: what's wrong, the button that sends it, and a way out. */
export default function FormFoot({ error, label, busy, onCancel = router.back }: { error?: ReactNode; label: string; busy?: boolean; onCancel?: () => void }) {
  return (
    <div className="flow-foot step-foot vf-foot">
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <BigButton submit loading={busy}>{busy ? t("Saving…") : label}</BigButton>
      <button type="button" className="step-cancel" onClick={onCancel}>{t("cancel")}</button>
    </div>
  );
}
