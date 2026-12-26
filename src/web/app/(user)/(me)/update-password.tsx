import { useState } from "react";
import { api, m } from "@/lib/convex";
import { passwordMessage } from "@/lib/supabase";
import { router } from "../../../router";
import Button from "../../../ui/Button";
import { TextField } from "../../../ui/Field";
import { toast } from "../../../ui/toast";
import { t } from "../../../ui/i18n";
import { friendlyError } from "../../../ui/errors";

/** Change your password while signed in. */
export default function UpdatePassword() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const r: any = await m((api as any).auth.changePassword, { currentPassword: current, newPassword: next });
      if (r?.success) { toast(t("Password changed")); router.back(); return; }
      const e = r?.userError;
      setError(e?.error === "INVALID_CREDENTIALS" ? "Your current password isn't right." : passwordMessage(e) ?? t("Couldn't change the password. Try again."));
    } catch (e: any) {
      setError(friendlyError(e, t("Couldn't change the password. Try again.")));
    } finally {
      setBusy(false);
    }
  };
  const toggle = <button type="button" className="icon-btn" aria-label={show ? "Hide passwords" : "Show passwords"} onClick={() => setShow((s) => !s)}><i className={`fa-solid fa-${show ? "eye-slash" : "eye"}`} aria-hidden="true" /></button>;
  return (
    <form className="page stack" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <TextField label={t("Current password")} type={show ? "text" : "password"} autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required action={toggle} />
      <TextField label={t("New password")} type={show ? "text" : "password"} autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required />
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <div className="flow-foot"><Button type="submit" block loading={busy}>{t("Change password")}</Button></div>
      <p className="small muted center">{t("Forgot it? Sign out and use “Forgot password” on the sign-in screen.")}</p>
    </form>
  );
}
