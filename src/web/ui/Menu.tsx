/**
 * Grouped menu panels (after LMAB's inset lists): a small uppercase label, then a
 * rounded panel of rows split by hairlines. A row is a link (chevron), a button,
 * a value to read, or a control on the right (a select, a switch, a segmented pick).
 */
import type { ReactNode, SelectHTMLAttributes } from "react";
import { Link } from "../router";
import Icon from "./Icon";
import PressButton from "./PressButton";

export function MenuGroup({ title, note, children }: { title?: ReactNode; note?: ReactNode; children: ReactNode }) {
  return (
    <section className="menu-group">
      {title ? <h2 className="section-title menu-group-title">{title}</h2> : null}
      <ul className="menu">{children}</ul>
      {note ? <p className="menu-note">{note}</p> : null}
    </section>
  );
}

type RowProps = {
  icon?: string;
  label: ReactNode;
  /** Grey text on the right: the current value. */
  value?: ReactNode;
  /** A second line under the label. */
  sub?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** A control on the right instead of a value (a switch, a segmented pick). */
  control?: ReactNode;
  tone?: "danger";
};

export function MenuRow({ icon, label, value, sub, href, onClick, control, tone }: RowProps) {
  const body = (
    <>
      {icon ? <span className="menu-icon" aria-hidden="true"><Icon name={icon} size={16} /></span> : null}
      <span className="menu-text">
        <span className="menu-label">{label}</span>
        {sub ? <span className="menu-sub">{sub}</span> : null}
      </span>
      {value != null && value !== "" ? <span className="menu-value">{value}</span> : null}
      {control}
      {href ? <Icon name="angle-right" className="menu-chevron" /> : null}
    </>
  );
  const cls = `menu-row${tone ? ` menu-row--${tone}` : ""}`;
  return (
    <li>
      {href ? <Link href={href} className={cls}>{body}</Link>
        : onClick ? <PressButton className={cls} onClick={onClick}>{body}</PressButton>
          : <div className={cls}>{body}</div>}
    </li>
  );
}

/** A row whose value is picked from a list: the native select sits over the whole row, see-through. */
export function MenuSelect({ icon, label, display, ...select }: { icon?: string; label: string; display: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <li>
      <label className="menu-row menu-row--select">
        {icon ? <span className="menu-icon" aria-hidden="true"><Icon name={icon} size={16} /></span> : null}
        <span className="menu-text"><span className="menu-label">{label}</span></span>
        <span className="menu-value" aria-hidden="true">{display}</span>
        <Icon name="chevron-down" className="menu-chevron" />
        <select className="menu-select" aria-label={label} {...select} />
      </label>
    </li>
  );
}

/** An on/off switch on the right of a row. */
export function MenuSwitch({ icon, label, sub, checked, onChange }: { icon?: string; label: ReactNode; sub?: ReactNode; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <li>
      <label className="menu-row">
        {icon ? <span className="menu-icon" aria-hidden="true"><Icon name={icon} size={16} /></span> : null}
        <span className="menu-text">
          <span className="menu-label">{label}</span>
          {sub ? <span className="menu-sub">{sub}</span> : null}
        </span>
        <input type="checkbox" role="switch" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      </label>
    </li>
  );
}
