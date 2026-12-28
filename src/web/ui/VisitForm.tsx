/** The past-visit form used by "Add visit" and "Edit visit" (from the Calendar). */
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import useStrings from "@/constants/strings";
import { router } from "../router";
import AvatarGroup from "./AvatarGroup";
import BigButton from "./BigButton";
import { Checkbox } from "./Field";
import Icon from "./Icon";
import SwipeRow from "./SwipeRow";
import { fromLocalInput, toLocalInput } from "./dates";
import { t, ml } from "./i18n";
import { toast } from "./toast";
import type { useVisitDraft } from "./visitDraft";

export default function VisitForm({ draft, submitLabel, busy, error, onSubmit, onCancel }: {
  draft: ReturnType<typeof useVisitDraft>;
  submitLabel: string;
  busy: boolean;
  error?: string;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const { getString } = useStrings();
  const queryClient = useQueryClient();
  const { location, attendeeIds, drinks, date, setDate, isPrivate, setIsPrivate } = draft;
  // Removing is instant, so the toast can put it straight back.
  const removeDrink = (id: string) => {
    const before = queryClient.getQueryData<any[]>(["selected", "visit_drinks"]) ?? drinks;
    const gone = before.find((d: any) => d.id === id);
    queryClient.setQueryData(["selected", "visit_drinks"], before.filter((d: any) => d.id !== id));
    toast(gone?.drink?.name ?? t("Drink removed"), "info", {
      label: t("Drink removed"),
      action: { label: t("Undo"), run: () => queryClient.setQueryData(["selected", "visit_drinks"], before) },
    });
  };
  const openDrink = (editId?: string) => {
    queryClient.setQueryData(["selected", "date"], date.toString());
    queryClient.setQueryData(["selected", "drink"], editId ? drinks.find((d) => d.id === editId)?.drink ?? null : null);
    router.push(editId ? { pathname: "/visits/drink", params: { edit: editId } } : "/visits/drink");
  };
  const now = toLocalInput(new Date());
  const local = toLocalInput(date);
  // Never in the future: a later time today snaps back to now, with a note.
  const clamp = (d: Date) => {
    if (d.getTime() <= Date.now()) return d;
    toast(t("Pick a time that isn't in the future."), "error");
    return new Date();
  };
  const setDay = (v: string) => v && setDate(clamp(fromLocalInput(`${v}T${local.slice(11)}`)));
  const setTime = (v: string) => v && setDate(clamp(fromLocalInput(`${local.slice(0, 10)}T${v}`)));
  return (
    <form className="page visit-form" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <div className="vf-row vf-place-row">
        <button type="button" className="vf-place" onClick={() => router.push("/searchLocations")} aria-label={getString("edit_visit.location.label")}>
          <span className={location ? "" : "muted"}>{location?.name ?? getString("edit_visit.location.placeholder")}</span>
          <Icon name="caret-down" />
        </button>
      </div>

      <div className="vf-row vf-when">
        <label className="vf-pick">
          <span>{format(date, "dd/MM/yyyy")}</span><Icon name="chevron-down" size={14} />
          <input type="date" name="visit-day" aria-label={t("Day")} value={local.slice(0, 10)} max={now.slice(0, 10)} onChange={(e) => setDay(e.target.value)} required />
        </label>
        <label className="vf-pick">
          <span>{format(date, "HH:mm")}</span><Icon name="chevron-down" size={14} />
          <input type="time" name="visit-time" aria-label={t("Time")} value={local.slice(11)} onChange={(e) => setTime(e.target.value)} required />
        </label>
      </div>

      <div className="vf-row vf-who">
        <h2 id="vf-who-title">{t("Add people")}</h2>
        {attendeeIds.length ? <button type="button" className="plain" onClick={() => router.push("/searchUsers")} aria-label={t("Change who was there")}><AvatarGroup userIds={attendeeIds} size={36} max={attendeeIds.length > 6 ? 5 : 6} /></button> : null}
        <button type="button" className="slot slot--round" onClick={() => router.push("/searchUsers")} aria-labelledby="vf-who-title"><Icon name="plus" size={15} /></button>
      </div>

      <div className="vf-drinks">
        {drinks.length ? (
          <ul className="vf-list">
            {drinks.map((d) => {
              const name = d.drink?.name ?? "";
              return (
                // The Calendar's rows, smaller: tap to edit, the bin (or a swipe) to remove.
                <SwipeRow key={d.id}
                  edit={{ label: t("Edit"), name: t("Edit %{name}", { name }), icon: "pen", run: () => openDrink(d.id) }}
                  remove={{ label: t("Delete"), name: t("Remove %{name}", { name }), icon: "trash", run: () => removeDrink(d.id) }}>
                  <div className="visit-row">
                    <span className="visit-row-time">{d.date ? <time>{format(new Date(d.date), "HH:mm")}</time> : null}</span>
                    <button type="button" className="visit-row-body" onClick={() => openDrink(d.id)}>
                      <span className="visit-row-name">{name}</span>
                      <span className="visit-row-sub">{ml(d.amount)}</span>
                    </button>
                    <button type="button" className="visit-row-edit" aria-label={t("Remove %{name}", { name })} onClick={() => removeDrink(d.id)}><Icon name="trash" size={14} /></button>
                  </div>
                </SwipeRow>
              );
            })}
          </ul>
        ) : null}
        <button type="button" className="slot" onClick={() => openDrink()}><Icon name="plus" /> {t("Add a drink")}</button>
      </div>

      <div className="vf-private">
        <Checkbox label={getString("home.actions.location.hide_button")} checked={isPrivate} onChange={setIsPrivate} />
        {isPrivate ? <p className="small">{getString("home.actions.location.hide_instructions")}</p> : null}
      </div>

      <div className="flow-foot step-foot vf-foot">
        {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
        <BigButton loading={busy} onClick={onSubmit}>{submitLabel}</BigButton>
        <button type="button" className="step-cancel" onClick={onCancel}>{getString("edit_visit.cancel")}</button>
      </div>
    </form>
  );
}
