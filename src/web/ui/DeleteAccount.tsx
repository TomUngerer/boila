import { useState } from "react";
import { api, m } from "@/lib/convex";
import { passwordMessage, supabase } from "@/lib/supabase";
import { useOnline } from "../offline/online";
import { PasswordField } from "./auth";
import Button from "./Button";
import { friendlyError } from "./errors";
import { t } from "./i18n";
import { MenuGroup, MenuRow } from "./Menu";
import Sheet from "./Sheet";

/** "Delete my account": says what goes, asks for the password, then signs out. */
export default function DeleteAccount() {
  const online = useOnline();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => { if (busy) return; setOpen(false); setPassword(""); setError(""); };
  const submit = async () => {
    setError("");
    if (!password) return setError(t("Enter your password."));
    setBusy(true);
    try {
      const r = await m(api.account.deleteAccount, { password });
      if (r.success) {
        // The account's gone whatever happens here: this only clears the phone.
        await supabase.auth.signOut().catch(() => {});
        location.assign("/sign-in");
        return;
      }
      setError(r.userError.error === "RATE_LIMITED" ? passwordMessage(r.userError) ?? "" : t("That password isn't right."));
    } catch (e) {
      setError(friendlyError(e, t("Couldn't delete your account. Try again.")));
    }
    setBusy(false);
  };
  return (
    <>
      <MenuGroup>
        <MenuRow onClick={() => setOpen(true)} icon="trash" label={t("Delete my account")} tone="danger" />
      </MenuGroup>
      <Sheet open={open} onClose={close} title={t("Delete your account?")}>
        <form className="stack" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
          <p>{t("Your profile, photo, visits, drinks, moods and buddies are deleted for good. Places and drinks you added stay, without your name.")}</p>
          <PasswordField label={t("Your password")} value={password} onChange={setPassword} autoComplete="current-password" />
          {!online ? <p className="bold">{t("You need a connection to delete your account.")}</p> : null}
          {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
          <div className="btn-row">
            <Button type="button" variant="light" onClick={close}>{t("Cancel")}</Button>
            <Button type="submit" variant="danger" loading={busy} disabled={!online}>{t("Delete")}</Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}
