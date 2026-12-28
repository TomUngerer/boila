import type { ReactNode } from "react";

export type Wrap = { label?: ReactNode; hint?: ReactNode; error?: ReactNode | null; className?: string };

/** A field's label, hint and error around its control. */
export function Frame({ id, label, hint, error, className = "", children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className={`field ${className}`}>
      {label ? <label className="field-label" htmlFor={id}>{label}</label> : null}
      {children}
      {hint ? <p className="field-hint" id={`${id}-hint`}>{hint}</p> : null}
      {error ? <p className="field-error" id={`${id}-error`} role="alert">{error}</p> : null}
    </div>
  );
}
