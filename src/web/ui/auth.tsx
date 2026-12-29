/** Shared pieces of the signed-out screens. */
import { EXACT } from "./exact";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LANGUAGES } from "@/constants/Data";
import { router } from "../router";
import Button from "./Button";
import { TextField } from "./Field";
import Logo from "./Logo";
import { t } from "./i18n";

export function AuthCard({ title, sub, children, hero }: { title: string; sub?: ReactNode; children: ReactNode; hero?: boolean }) {
  return (
    <div className="auth">
      <div className="auth-card">
        {hero ? <span className="auth-hero"><Logo size={104} /></span> : null}
        <h1 className="auth-title">{title}</h1>
        {sub ? <p className="auth-sub">{sub}</p> : null}
        {children}
      </div>
    </div>
  );
}

export function PasswordField({ label, value, onChange, autoComplete, hint, autoFocus }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string; hint?: string; autoFocus?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <TextField label={label} hint={hint} type={shown ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} autoFocus={autoFocus} {...EXACT} required
      action={<button type="button" className="field-action" onClick={() => setShown((s) => !s)} aria-pressed={shown}>{shown ? t("Hide") : t("Show")}</button>} />
  );
}

/** EN / FR switch, kept in ["selected", "language"] like the APK. */
export function LanguageSwitch() {
  const queryClient = useQueryClient();
  const [lang, setLang] = useState<string>(() => (queryClient.getQueryData(["selected", "language"]) as string) || "en");
  useEffect(() => { queryClient.setQueryData(["selected", "language"], lang); }, [lang]);
  return (
    <div className="lang-switch" role="group" aria-label={t("Language")}>
      {LANGUAGES.map((l) => <button key={l.value} type="button" aria-pressed={lang === l.value} onClick={() => setLang(l.value)}><span aria-hidden="true">{l.flag}</span> {l.value.toUpperCase()}</button>)}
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
