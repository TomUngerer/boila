/** Shared pieces of the signed-out screens. */
import useStrings from "@/constants/strings";
import { EXACT } from "./exact";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LANGUAGES } from "@/constants/Data";
import { Link, router } from "../router";
import Button from "./Button";
import { TextField } from "./Field";
import Flag from "./Flag";
import { BeerGlass } from "./drink/BeerAmount";
import { t } from "./i18n";

/** At the top of both forms, so whichever one you need is in sight. */
function AuthTabs({ on }: { on: "in" | "up" }) {
  return (
    <nav className="auth-tabs">
      <Link href="/sign-in" replace aria-current={on === "in" ? "page" : undefined}>{t("I have an account")}</Link>
      <Link href="/sign-up" replace aria-current={on === "up" ? "page" : undefined}>{t("Create an account")}</Link>
    </nav>
  );
}

/** `from`: who it's from, above the title; the tab is then named after it. */
export function AuthCard({ title, sub, children, hero, tabs, photo, from }: { from?: string; photo?: ReactNode; tabs?: "in" | "up"; title: string; sub?: ReactNode; children: ReactNode; hero?: boolean }) {
  // The tab's title: in the page's HTML it's in English. Signing in has a greeting for a heading, so it's named here.
  const { getString } = useStrings();
  const tab = hero ? getString("auth.login.title") : from ?? title;
  useEffect(() => { document.title = `${tab} · Boilà`; }, [tab]);
  return (
    <div className="auth">
      <div className="auth-card">
        {tabs ? <AuthTabs on={tabs} /> : null}
        {hero ? <span className="auth-hero"><BeerGlass ml={500} size={88} /></span> : null}
        {photo ? <span className="auth-photo">{photo}</span> : null}
        {from ? <p className="auth-from">{from}</p> : null}
        <h1 className="auth-title">{title}</h1>
        {sub ? <p className="auth-sub">{sub}</p> : null}
        {children}
      </div>
    </div>
  );
}

export function PasswordField({ label, value, onChange, autoComplete, hint, error, autoFocus }: { error?: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string; hint?: string; autoFocus?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <TextField label={label} hint={hint} error={error} type={shown ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} autoFocus={autoFocus} {...EXACT} required
      action={<button type="button" className="field-action" onClick={() => setShown((s) => !s)} aria-pressed={shown}>{shown ? t("Hide") : t("Show")}</button>} />
  );
}

/** EN / FR switch, kept in ["selected", "language"] like the APK. */
export function LanguageSwitch() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<string>(() => (queryClient.getQueryData(["selected", "language"]) as string) || "fr");
  useEffect(() => { queryClient.setQueryData(["selected", "language"], lang); }, [lang]);
  return (
    <div className="lang-switch" role="group" aria-label={t("Language")}>
      {LANGUAGES.map((l) => <button key={l.value} type="button" aria-pressed={lang === l.value} onClick={() => setLang(l.value)}><Flag of={l.value} /> {l.value.toUpperCase()}</button>)}
    </div>
  );
}

export function Message({ title, children, action = t("Go to sign in"), href = "/sign-in" }: { title: string; children?: ReactNode; action?: string | null; href?: string }) {
  return (
    <AuthCard title={title} sub={children}>
      {action ? <Button block onClick={() => router.replace(href)}>{action}</Button> : <div className="spinner" aria-hidden="true" />}
    </AuthCard>
  );
}
