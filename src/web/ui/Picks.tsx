/** The app's own drop-downs: a list, a date or a time, picked in a sheet. Values are the ones the native inputs used ("2026-12-28", "18:30"). */
import { useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import BigButton from "./BigButton";
import { describedBy } from "./describedBy";
import { Frame, type Wrap } from "./Frame";
import Icon from "./Icon";
import PressButton from "./PressButton";
import Sheet from "./Sheet";
import Wheel from "./Wheel";
import { currentLang, t } from "./i18n";
import { haptic } from "./haptics";

export type Option = { value: string; label: ReactNode };
type Ask = { title: string; onClose: () => void };
const two = (n: number) => String(n).padStart(2, "0");
const range = (from: number, to: number, step = 1) => Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, i) => from + i * step);
const locale = () => (currentLang() === "fr" ? fr : undefined);

/** Opens a sheet, and gives the focus back to what opened it. In <body>, so no form styles it. */
function useAsk(sheet: (close: () => void) => ReactNode) {
  const [from, setFrom] = useState<HTMLElement | null>(null);
  const close = () => { setFrom(null); requestAnimationFrame(() => from?.focus({ preventScroll: true })); };
  return [() => setFrom((document.activeElement as HTMLElement) ?? document.body), from ? createPortal(sheet(close), document.body) : null] as const;
}

function ListSheet({ title, onClose, options, value, onPick }: Ask & { options: Option[]; value: string; onPick: (v: string) => void }) {
  return (
    <Sheet open onClose={onClose} title={title}>
      <ul className="opts">
        {options.map((o) => (
          <li key={o.value}>
            <PressButton className="opt" aria-pressed={o.value === value} onClick={() => { haptic(); onPick(o.value); onClose(); }}>
              <span>{o.label}</span>{o.value === value ? <Icon name="check" size={16} /> : null}
            </PressButton>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

function TimeSheet({ title, onClose, value, onPick, step = 1 }: Ask & { value: string; onPick: (v: string) => void; step?: number }) {
  const [h, setH] = useState(Number(value.slice(0, 2)) || 0);
  const [m, setM] = useState(Number(value.slice(3, 5)) || 0);
  // An odd time already saved stays in the list.
  const minutes = [...new Set([...range(0, 59, step), Number(value.slice(3, 5)) || 0])].sort((a, b) => a - b);
  return (
    <Sheet open onClose={onClose} title={title}>
      <div className="wheels wheels--time">
        <Wheel label={t("Hour")} options={range(0, 23).map((n) => ({ value: n, label: two(n) }))} value={h} onChange={setH} />
        <span aria-hidden="true">:</span>
        <Wheel label={t("Minutes")} options={minutes.map((n) => ({ value: n, label: two(n) }))} value={m} onChange={setM} />
      </div>
      <BigButton onClick={() => { onPick(`${two(h)}:${two(m)}`); onClose(); }}>{t("Done")}</BigButton>
    </Sheet>
  );
}

/** `start`: where the wheels are when there's no date yet. Nothing outside min and max can be picked. */
function DateSheet({ title, onClose, value, onPick, min, max, start }: Ask & { value: string; onPick: (v: string) => void; min: string; max: string; start?: string }) {
  const parts = (s: string) => s.split("-").map(Number);
  const [y0, m0, d0] = parts(value || start || max);
  const [y, setY] = useState(y0);
  const [mo, setMo] = useState(m0);
  const [d, setD] = useState(d0);
  const [minY, minM, minD] = parts(min), [maxY, maxM, maxD] = parts(max);
  const months = range(y === minY ? minM : 1, y === maxY ? maxM : 12);
  const month = Math.max(months[0], Math.min(mo, months[months.length - 1]));
  const days = range(y === minY && month === minM ? minD : 1, y === maxY && month === maxM ? maxD : new Date(y, month, 0).getDate());
  const day = Math.max(days[0], Math.min(d, days[days.length - 1]));
  return (
    <Sheet open onClose={onClose} title={title}>
      <div className="wheels wheels--date">
        <Wheel label={t("Day")} options={days.map((n) => ({ value: n, label: String(n) }))} value={day} onChange={setD} />
        <Wheel label={t("Month")} options={months.map((n) => ({ value: n, label: format(new Date(2000, n - 1, 1), "MMMM", { locale: locale() }) }))} value={month} onChange={setMo} />
        <Wheel label={t("Year")} options={range(minY, maxY).map((n) => ({ value: n, label: String(n) }))} value={y} onChange={setY} />
      </div>
      <BigButton onClick={() => { onPick(`${y}-${two(month)}-${two(day)}`); onClose(); }}>{t("Done")}</BigButton>
    </Sheet>
  );
}

// ------------------------------------------------------------ in a form

type FieldProps = Wrap & { label: string; value: string; onChange: (v: string) => void };

function OpenField({ label, hint, error, className, shown, placeholder, onClick }: Wrap & { label: string; shown?: ReactNode; placeholder?: string; onClick: () => void }) {
  const id = useId();
  return (
    <Frame id={id} label={label} hint={hint} error={error} className={className}>
      <PressButton id={id} className="picker-btn" data-empty={!shown} onClick={onClick} aria-haspopup="dialog" aria-describedby={describedBy(id, hint, error)} aria-label={typeof shown === "string" ? `${label} ${shown}` : undefined}>
        <span className="ellipsis">{shown || placeholder}</span>
        <i className="fa-solid fa-chevron-down" aria-hidden="true" />
      </PressButton>
    </Frame>
  );
}

export function SelectField({ value, onChange, options, ...wrap }: FieldProps & { options: Option[] }) {
  const [ask, sheet] = useAsk((close) => <ListSheet title={wrap.label} onClose={close} options={options} value={value} onPick={onChange} />);
  return <><OpenField {...wrap} shown={options.find((o) => o.value === value)?.label} onClick={ask} />{sheet}</>;
}

export function TimeField({ value, onChange, step = 5, ...wrap }: FieldProps & { step?: number }) {
  const [ask, sheet] = useAsk((close) => <TimeSheet title={wrap.label} onClose={close} value={value} onPick={onChange} step={step} />);
  return <><OpenField {...wrap} shown={value} onClick={ask} />{sheet}</>;
}

/** The wheels, for a date that can also be typed: a button at the end of a date of birth (BirthField.tsx), like the search box's. */
export function DateButton({ title, value, onChange, min, max, start }: { title: string; value: string; onChange: (v: string) => void; min: string; max: string; start?: string }) {
  const [ask, sheet] = useAsk((close) => <DateSheet title={title} onClose={close} value={value >= min && value <= max ? value : ""} onPick={onChange} min={min} max={max} start={start} />);
  return <><button type="button" className="search-go" aria-haspopup="dialog" aria-label={t("Choose a date")} onClick={ask}><Icon name="cake-candles" size={17} /></button>{sheet}</>;
}

// ------------------------------------------- the visit form's day and time

function Inline({ label, shown, onClick }: { label: string; shown: string; onClick: () => void }) {
  return <PressButton className="vf-pick" aria-haspopup="dialog" aria-label={`${label} ${shown}`} onClick={onClick}><span>{shown}</span><Icon name="chevron-down" size={14} /></PressButton>;
}

export function DayPick({ value, onChange, max }: { value: string; onChange: (v: string) => void; max: string }) {
  const min = `${Number(max.slice(0, 4)) - 10}-01-01`;
  const [ask, sheet] = useAsk((close) => <DateSheet title={t("Day")} onClose={close} value={value} onPick={onChange} min={value < min ? value : min} max={max} />);
  return <><Inline label={t("Day")} shown={value.split("-").reverse().join("/")} onClick={ask} />{sheet}</>;
}

export function TimePick({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [ask, sheet] = useAsk((close) => <TimeSheet title={t("Time")} onClose={close} value={value} onPick={onChange} />);
  return <><Inline label={t("Time")} shown={value} onClick={ask} />{sheet}</>;
}

/** A settings row whose value is picked from a list. */
export function MenuSelect({ icon, label, options, value, onChange }: { icon?: string; label: string; options: Option[]; value: string; onChange: (v: string) => void }) {
  const [ask, sheet] = useAsk((close) => <ListSheet title={label} onClose={close} options={options} value={value} onPick={onChange} />);
  return (
    <li>
      <PressButton className="menu-row" aria-haspopup="dialog" onClick={ask}>
        {icon ? <span className="menu-icon" aria-hidden="true"><Icon name={icon} size={16} /></span> : null}
        <span className="menu-text"><span className="menu-label">{label}</span></span>
        <span className="menu-value">{options.find((o) => o.value === value)?.label}</span>
        <Icon name="chevron-down" className="menu-chevron" />
      </PressButton>
      {sheet}
    </li>
  );
}
