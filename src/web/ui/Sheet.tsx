import { useEffect, useRef, type ReactNode } from "react";
import { t } from "./i18n";

/** A bottom sheet on phones, a centred dialog on wide screens. `middle`: in the middle on phones too. Uses <dialog>, so Esc and focus work. Without `title`, what's inside has its own (id "sheet-title") and its own way to close. */
export default function Sheet({ open, onClose, title, middle, children }: { open: boolean; middle?: boolean; onClose: () => void; title?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // One that opens by itself starts at its title: no ring on a button nobody reached for.
      if (middle) d.querySelector<HTMLElement>("#sheet-title")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open, middle]);
  return (
    <dialog
      ref={ref}
      className={middle ? "sheet sheet--middle" : "sheet"}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="sheet-title"
    >
      {open ? (
        <div className="sheet-panel">
          {title === undefined ? null : <div className="sheet-head">
            <h2 className="sheet-title" id="sheet-title">{title}</h2>
            <button type="button" className="icon-btn" aria-label={t("Close")} onClick={onClose}>
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>}
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
