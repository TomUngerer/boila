import type { ReactNode } from "react";
import { Loading } from "../router";
import { t } from "./i18n";
import { SkRows } from "./Skeleton";

export { Loading };

/** "Nothing here yet" with an optional next step. `page`: it's all there is on the screen, so it's the heading. */
export function Empty({ title, children, action, icon, page }: { page?: boolean; title: ReactNode; children?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="empty">
      {icon ? <div style={{ fontSize: 32 }} aria-hidden="true">{icon}</div> : null}
      {page ? <h1 className="empty-title">{title}</h1> : <p className="empty-title">{title}</p>}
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

/** Placeholder rows while a list loads, under a page already drawn. */
export function SkeletonList({ rows = 4 }: { rows?: number; height?: number }) {
  return <div className="skel" aria-hidden="true"><SkRows rows={rows} /></div>;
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
