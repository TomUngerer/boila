/** Signed in, but no profile yet (signed up with Google or by link, or in another browser). */
import { Wordmark } from "./Logo";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api, q } from "@/lib/convex";
import { authFns } from "@/lib/supabase";
import Button from "./Button";
import ProfileFields from "./ProfileFields";
import { checkProfile, EMPTY_PROFILE, type ProfileInput } from "./profileInput";
import { AuthCard } from "./auth";
import { t } from "./i18n";

export default function CompleteProfile() {
  const updateMe = useMutation((api as any).people.updateMe);
  const me = useQuery(api.people.me, {}); // Google gives a name to start from
  const [typed, setTyped] = useState<Partial<ProfileInput>>({});
  const p: ProfileInput = { ...EMPTY_PROFILE, firstName: me?.f_name ?? "", lastName: me?.l_name ?? "", ...typed };
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setError("");
    const bad = checkProfile(p);
    if (bad) return setError(bad);
    setBusy(true);
    try {
      if (await q((api as any).people.usernameTaken, { username: p.username.trim() })) return setError(t("That username is taken. Try another one."));
      await updateMe({ updates: { username: p.username.trim(), f_name: p.firstName.trim(), l_name: p.lastName.trim(), dob: p.dob, language: document.documentElement.lang === "fr" ? "fr" : "en" } });
    } catch (e: any) {
      setError(e?.data?.message ?? t("Something went wrong. Give it another go."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth-shell">
      <header className="auth-top"><span className="auth-brand"><Wordmark height={26} /></span></header>
      <main>
        <AuthCard title={t("One last step")} sub={t("Tell us a little about yourself so your mates can find you.")}>
          <form className="stack" onSubmit={(e) => { e.preventDefault(); save(); }} noValidate>
            <ProfileFields value={p} onChange={(x) => setTyped((o) => ({ ...o, ...x }))} />
            {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
            <p className="center small muted">{t("By creating an account you accept the")} <a className="link" href="/settings/terms-and-conditions" target="_blank">{t("terms and conditions")}</a>.</p>
            <Button type="submit" block loading={busy}>{t("Save and start")}</Button>
          </form>
          <nav className="auth-links"><button type="button" className="link" onClick={async () => { await authFns.signOut?.(); location.assign("/sign-in"); }}>{t("Sign out")}</button></nav>
        </AuthCard>
      </main>
    </div>
  );
}
