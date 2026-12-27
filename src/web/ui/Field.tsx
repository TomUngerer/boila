import { useId, type CSSProperties, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useRef } from "react";
import { t } from "./i18n";

type Wrap = { label?: ReactNode; hint?: ReactNode; error?: ReactNode | null; className?: string };

function Frame({ id, label, hint, error, className = "", children }: Wrap & { id: string; children: ReactNode }) {
  return (
    <div className={`field ${className}`}>
      {label ? <label className="field-label" htmlFor={id}>{label}</label> : null}
      {children}
      {hint ? <p className="field-hint" id={`${id}-hint`}>{hint}</p> : null}
      {error ? <p className="field-error" id={`${id}-error`} role="alert">{error}</p> : null}
    </div>
  );
}

function describedBy(id: string, hint?: ReactNode, error?: ReactNode | null) {
  return [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
}

/** A labelled text input. `suffix` sits inside on the right ("ml", "%"). */
export function TextField({ label, hint, error, className, suffix, action, ...input }: Wrap & { suffix?: ReactNode; action?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const auto = useId();
  const id = input.id ?? auto;
  const el = <input id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...input} />;
  return (
    <Frame id={id} label={label} hint={hint} error={error} className={className}>
      {suffix || action ? (
        <div className="input-group">
          {el}
          {suffix ? <span className="input-suffix">{suffix}</span> : null}
          {action ? <span className="input-action">{action}</span> : null}
        </div>
      ) : el}
    </Frame>
  );
}

export function TextArea({ label, hint, error, className, ...input }: Wrap & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const auto = useId();
  const id = input.id ?? auto;
  return (
    <Frame id={id} label={label} hint={hint} error={error} className={className}>
      <textarea id={id} className="textarea" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...input} />
    </Frame>
  );
}

export function SelectField({ label, hint, error, className, children, ...input }: Wrap & SelectHTMLAttributes<HTMLSelectElement>) {
  const auto = useId();
  const id = input.id ?? auto;
  return (
    <Frame id={id} label={label} hint={hint} error={error} className={className}>
      <select id={id} className="select" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error)} {...input}>
        {children}
      </select>
    </Frame>
  );
}

/** A field that opens a picker screen (drink, location, country…). */
export function PickerField({ label, value, placeholder, onClick, error, hint }: Wrap & { value?: ReactNode; placeholder: string; onClick: () => void }) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} error={error}>
      <button id={id} type="button" className="picker-btn" data-empty={!value} onClick={onClick} aria-describedby={describedBy(id, hint, error)}
        aria-label={typeof label === "string" && typeof value === "string" && value ? `${label} ${value}` : undefined}>
        <span className="ellipsis">{value || placeholder}</span>
        <i className="fa-solid fa-chevron-right" aria-hidden="true" />
      </button>
    </Frame>
  );
}

export function Checkbox({ label, checked, onChange, hint }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: ReactNode }) {
  return (
    <div className="stack-sm">
      <label className="check">
        <input type="checkbox" name={typeof label === "string" ? label : undefined} checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span>{label}</span>
      </label>
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

/** `big` (Explore): a blinking cursor on the left while it's empty, and the magnifying glass as a button on the right. */
export function SearchInput({ value, onChange, placeholder = "Search", autoFocus, label = "Search", big }: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean; label?: string; big?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  // Nothing typed yet: start typing. Something typed: the results are already there, so put the keyboard away.
  const go = () => {
    const input = box.current?.querySelector("input");
    if (value.trim()) input?.blur(); else input?.focus();
  };
  return (
    <div className={big ? "search search--big" : "search"} role="search" ref={box}>
      {!big ? <i className="fa-solid fa-magnifying-glass muted" aria-hidden="true" /> : !value ? <span className="search-cursor" aria-hidden="true" /> : null}
      <input type="search" name="q" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} autoFocus={autoFocus} enterKeyHint="search" autoComplete="off" />
      {value ? (
        <button type="button" className="icon-btn" aria-label={t("Clear search")} onClick={() => onChange("")}>
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      ) : null}
      {big ? <button type="button" className="search-go" aria-label={t("Search")} onClick={go}><i className="fa-solid fa-magnifying-glass" aria-hidden="true" /></button> : null}
    </div>
  );
}

/** Day / Week / Month style switch. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
  const i = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className="segmented" role="group" aria-label={label} style={{ "--n": options.length, "--i": i } as CSSProperties}>
      <span className="segmented-thumb" aria-hidden="true" />
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
