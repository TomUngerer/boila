import { useState, type ReactNode } from "react";
import { t } from "./i18n";

/** Rows joined into one block, the first few of them: a button shows the rest. */
export default function StackList<T extends { id: any }>({ items, row, max = 5 }: { items: T[]; row: (x: T) => ReactNode; max?: number }) {
  const [all, setAll] = useState(false);
  // One more than the limit is shown rather than hidden behind a button of the same size.
  const shown = all || items.length <= max + 1 ? items : items.slice(0, max);
  return (
    <ul className="list list--stack">
      {shown.map((x) => <li key={x.id}>{row(x)}</li>)}
      {shown.length < items.length ? <li><button type="button" className="item item--more" onClick={() => setAll(true)}>{t("Show all %{n}", { n: items.length })}</button></li> : null}
    </ul>
  );
}
