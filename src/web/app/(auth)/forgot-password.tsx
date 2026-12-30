import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { isValidEmail } from "@/helpers/formValidations";
import useStrings from "@/constants/strings";
import { Link } from "../../router";
import Button from "../../ui/Button";
import { TextField } from "../../ui/Field";
import { AuthCard } from "../../ui/auth";
import { t } from "../../ui/i18n";

export default function ForgotPassword() {
  const { getString } = useStrings();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const submit = async () => {
    setError("");
    const v = isValidEmail(email.trim(), []);
    if (!v.isValid) return setError(t(v.message));
    setBusy(true);
    const { error: authError } = await supabase.auth.resetPasswordForEmail(email);
    setBusy(false);
    authError ? setError(authError.message) : setSent(true);
  };
  if (sent) return (
    <AuthCard title={t("Check your email")} sub={<>{t("If an account uses")} <strong>{email.trim()}</strong>{t(", a link is on its way. Open it in this browser within 10 minutes to choose a new password.")}</>}>
      <Button variant="light" block onClick={() => setSent(false)}>{t("Use another email")}</Button>
      <nav className="auth-links"><Link href="/sign-in" className="link">{getString("auth.sign_in_link")}</Link></nav>
    </AuthCard>
  );
  return (
    <AuthCard title={getString("auth.forgot_password.title")} sub={t("Enter your email and we'll send you a link to choose a new password.")}>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate>
        <TextField label={getString("auth.forgot_password.email_label")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={getString("auth.forgot_password.email_placeholder")} autoFocus required />
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
        <Button type="submit" block loading={busy}>{t("Email me a link")}</Button>
      </form>
      <nav className="auth-links"><Link href="/sign-in" className="link">{getString("auth.sign_in_link")}</Link></nav>
    </AuthCard>
  );
}
