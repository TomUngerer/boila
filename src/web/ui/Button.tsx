import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "../router";
import { usePress } from "./usePress";

const nothing = () => {};

type Look = { variant?: "default" | "primary" | "light" | "danger" | "outline" | "text"; size?: "large" | "small"; block?: boolean; loading?: boolean };

function cls({ variant = "default", size = "large", block }: Look, extra = "") {
  return ["btn", variant !== "default" && `btn--${variant}`, size === "small" && "btn--small", block && "btn--block", extra].filter(Boolean).join(" ");
}

/** The APK's pill button. `press` in place of `onClick` finishes the press before acting: for one that closes a sheet, or it's gone before it moves. */
export default function Button({ variant, size, block, loading, children, className, disabled, type = "button", press, ...rest }: Look & { press?: () => void } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const pressed = usePress(press ?? nothing);
  return (
    <button type={type} className={cls({ variant, size, block }, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest} {...(press ? pressed : {})}>
      {loading ? <span className="spinner spinner--sm" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

/** A pill button that goes somewhere. */
export function ButtonLink({ href, variant, size, block, children, className, ...rest }: Look & { href: string; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <Link href={href} className={cls({ variant, size, block }, className)} {...rest}>
      {children}
    </Link>
  );
}

/** A round icon button (header actions, close…). */
export function IconButton({ icon, label, onClick, href, filled, className = "" }: { icon: ReactNode; label: string; onClick?: () => void; href?: string; filled?: boolean; className?: string }) {
  const c = `icon-btn ${filled ? "icon-btn--filled" : ""} ${className}`;
  if (href) return <Link href={href} className={c} aria-label={label} title={label}>{icon}</Link>;
  return <button type="button" className={c} aria-label={label} title={label} onClick={onClick}>{icon}</button>;
}
