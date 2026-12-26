import type { ReactNode } from "react";
import { Loading } from "../router";
import { t } from "./i18n";

export { Loading };

/** "Nothing here yet" with an optional next step. */
export function Empty({ title, children, action, icon }: { title: ReactNode; children?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty">
      {icon ? <div style={{ fontSize: 32 }} aria-hidden="true">{icon}</div> : null}
      <p className="empty-title">{title}</p>
      {children ? <p>{children}</p> : null}
      {action}
    </div>
  );
}

export function ErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  const msg = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <div className="notice notice--error stack-sm" role="alert">
      <p>{msg}</p>
      {retry ? <button type="button" className="link" onClick={retry}>{t("Try again")}</button> : null}
    </div>
  );
}

/** Grey placeholder rows while a list loads. */
export function SkeletonList({ rows = 4, height = 64 }: { rows?: number; height?: number }) {
  return (
    <div className="stack-sm" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton" style={{ height }} />)}
    </div>
  );
}

export function Section({ title, link, children, id }: { title: ReactNode; link?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="section" aria-labelledby={id}>
      <div className="section-head">
        <h2 className="section-title" id={id}>{title}</h2>
        {link}
      </div>
      {children}
    </section>
  );
}
