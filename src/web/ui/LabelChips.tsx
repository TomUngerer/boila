import type { Attribute } from "@/api/attributes/attributes";
import { haptic } from "./haptics";
import { t } from "./i18n";

/** Amenities, or a drink's labels, to tick in a form: as many as apply. */
export default function LabelChips({ items, value, onChange }: { items: Attribute[]; value: number[]; onChange: (ids: number[]) => void }) {
  return (
    <div className="row-wrap">
      {items.map((a) => {
        const on = value.includes(a.id);
        return (
          <button key={a.id} type="button" className="chip" aria-pressed={on} onClick={() => { haptic("tick"); onChange(on ? value.filter((x) => x !== a.id) : [...value, a.id]); }}>
            <i className={`fa-solid fa-${a.icon || "question"}`} aria-hidden="true" /> {t(a.name)}
          </button>
        );
      })}
    </div>
  );
}
