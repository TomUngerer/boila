import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, q } from "@/lib/convex";
import { supabase } from "@/lib/supabase";
import { isValidEmail, isValidPassword } from "@/helpers/formValidations";
import { CURRENT_CITIES } from "@/constants/Data";
import useStrings from "@/constants/strings";
import { Link } from "../../router";
import Button from "../../ui/Button";
import { SelectField, TextField } from "../../ui/Field";
import ProfileFields from "../../ui/ProfileFields";
import { checkProfile, EMPTY_PROFILE, type ProfileInput } from "../../ui/profileInput";
import { AuthCard, PasswordField } from "../../ui/auth";
import { t } from "../../ui/i18n";

export default function SignUp() {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const [p, setP] = useState<ProfileInput>(EMPTY_PROFILE);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState("mrs");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const submit = async () => {
    setError("");
    const bad = checkProfile(p);
    if (bad) return setError(t(bad));
    const e = isValidEmail(email.trim(), []);
    if (!e.isValid) return setError(t(e.message));
    const pw = isValidPassword(password);
    if (!pw.isValid) return setError(t(pw.message));
    setBusy(true);
    try {
      if (await q((api as any).people.usernameTaken, { username: p.username.trim() })) return setError(t("That username is taken. Try another one."));
      const { error: authError } = await supabase.auth.signUp({ email, password, options: { data: {
        dob: p.dob, f_name: p.firstName.trim(), l_name: p.lastName.trim(), username: p.username.trim(), city,
        language: (queryClient.getQueryData(["selected", "language"]) as string) || "en",
      } } });
      authError ? setError(authError.message) : setSentTo(email.trim());
    } finally {
      setBusy(false);
    }
  };
  if (sentTo) return (
    <AuthCard title={t("Check your email")} sub={<>{t("We sent a link to")} <strong>{sentTo}</strong>{t(". Open it in this browser to confirm your address and start.")}</>}>
      <nav className="auth-links"><Link href="/sign-in" className="link">{getString("auth.sign_in_link")}</Link></nav>
    </AuthCard>
  );
  return (
    <AuthCard title={getString("auth.sign_up.title")} sub={getString("auth.sign_up.subtitle")}>
      <form className="stack" onSubmit={(ev) => { ev.preventDefault(); submit(); }} noValidate>
        <ProfileFields value={p} onChange={(x) => setP((o) => ({ ...o, ...x }))} />
        <SelectField label={t("Where you drink most")} value={city} onChange={(ev) => setCity(ev.target.value)}>
          {CURRENT_CITIES.filter((c) => c.value !== "away").map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </SelectField>
        <TextField label={getString("auth.sign_up.email_label")} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(ev) => setEmail(ev.target.value)} placeholder={getString("auth.sign_up.email_placeholder")} required />
        <PasswordField label={getString("auth.sign_up.password_label")} hint={getString("auth.sign_up.password_instructions")} value={password} onChange={setPassword} autoComplete="new-password" />
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
        <Button type="submit" block loading={busy}>{getString("auth.sign_up.button")}</Button>
      </form>
      <nav className="auth-links"><Link href="/sign-in" className="link">{t("Already have an account?")} {getString("auth.sign_in_link")}</Link></nav>
    </AuthCard>
  );
}
