/** Signed in, but no profile yet (signed up by link, or in another browser). */
import { Wordmark } from "./Logo";
import { useState } from "react";
import { useMutation } from "convex/react";
import { api, q } from "@/lib/convex";
import { authFns } from "@/lib/supabase";
import Button from "./Button";
import ProfileFields from "./ProfileFields";
import { checkProfile, EMPTY_PROFILE, type ProfileInput } from "./profileInput";
import { AuthCard } from "./auth";
import { t } from "./i18n";

export default function CompleteProfile() {
  const updateMe = useMutation((api as any).people.updateMe);
  const [p, setP] = useState<ProfileInput>(EMPTY_PROFILE);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setError("");
    const bad = checkProfile(p);
    if (bad) return setError(bad);
    setBusy(true);
    try {
      if (await q((api as any).people.usernameTaken, { username: p.username.trim() })) return setError("That username is taken. Try another one.");
      await updateMe({ updates: { username: p.username.trim(), f_name: p.firstName.trim(), l_name: p.lastName.trim(), dob: p.dob, language: "en" } });
    } catch (e: any) {
      setError(e?.data?.message ?? t("Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth-shell">
      <header className="auth-top"><span className="auth-brand"><Wordmark height={26} /></span></header>
      <main>
        <AuthCard title={t("One last step")} sub="Tell us who you are so your friends can find you.">
          <form className="stack" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
            <ProfileFields value={p} onChange={(x) => setP((o) => ({ ...o, ...x }))} />
            {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
            <Button type="submit" block loading={busy}>{t("Save and start")}</Button>
          </form>
          <nav className="auth-links"><button type="button" className="link" onClick={async () => { await authFns.signOut?.(); location.assign("/sign-in"); }}>{t("Sign out")}</button></nav>
        </AuthCard>
      </main>
    </div>
  );
}
