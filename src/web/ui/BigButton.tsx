import type { ReactNode } from "react";
import { usePress } from "./usePress";

/** The big buttons of Today and the check-in steps, in the logo's lettering, maybe with a smaller second line. */
export default function BigButton({ children, sub, small, tone = "ink", onClick, disabled, loading, label, className = "", submit }: {
  children: ReactNode; sub?: string; small?: boolean; tone?: "ink" | "grey" | "tint" | "paper"; onClick?: () => void;
  /** Sends the form it is in (so Enter does too), instead of onClick. */
  submit?: boolean;
  disabled?: boolean; loading?: boolean; label?: string; className?: string;
}) {
  const press = usePress(onClick ?? (() => {}));
  return (
    <button type={submit ? "submit" : "button"} className={`big ${className}`} data-small={small || undefined} data-tone={tone} {...(submit ? {} : press)}
      disabled={disabled || loading} aria-busy={loading || undefined} aria-label={label}>
      <span>{loading ? <span className="spinner spinner--sm" aria-hidden="true" /> : null}{children}</span>
      {sub ? <small>{sub}</small> : null}
    </button>
  );
}
