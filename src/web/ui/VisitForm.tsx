/** The past-visit form used by "Add visit" and "Edit visit" (from the Calendar). */
import { useEffect, useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useSelectedLocationQuery, useSelectedUsersQuery, useSelectedVisitDrinksQuery } from "@/api/selected";
import useStrings from "@/constants/strings";
import { router } from "../router";
import AvatarGroup from "./AvatarGroup";
import Button from "./Button";
import { Checkbox } from "./Field";
import Icon from "./Icon";
import { fromLocalInput, toLocalInput } from "./dates";
import { t, ml } from "./i18n";
import { toast } from "./toast";

export type VisitDraft = { location: any; date: Date; attendeeIds: string[]; drinks: any[]; isPrivate: boolean };

export function useVisitDraft(initialDate: Date) {
  const { data: location } = useSelectedLocationQuery();
  const { data: users } = useSelectedUsersQuery();
  const { data: drinks } = useSelectedVisitDrinksQuery();
  const [date, setDate] = useState(initialDate);
  useEffect(() => setDate(initialDate), [initialDate.getTime()]);
  const [isPrivate, setIsPrivate] = useState(false);
  const ids = ((users as any[]) ?? []).map((u: any) => (typeof u === "string" ? u : u?.user_id ?? u?.id)).filter(Boolean);
  return { location: location ?? null, attendeeIds: ids, drinks: ((drinks as any[]) ?? []).filter((d: any) => d?.drink), date, setDate, isPrivate, setIsPrivate };
}

export function resetSelection(queryClient: ReturnType<typeof useQueryClient>) {
  for (const k of ["location", "date", "drink"]) queryClient.setQueryData(["selected", k], null);
  queryClient.setQueryData(["selected", "users"], []);
  queryClient.setQueryData(["selected", "visit_drinks"], []);
}

export default function VisitForm({ draft, submitLabel, busy, error, onSubmit, onCancel, onDelete }: {
  draft: ReturnType<typeof useVisitDraft>;
  submitLabel: string;
  busy: boolean;
  error?: string;
  onSubmit: () => void;
  onCancel: () => void;
  /** Shown as a bin next to the place (editing only). */
  onDelete?: () => void;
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
    router.push(editId ? { pathname: "/visits/(drinks)/new", params: { edit: editId } } : "/visits/(drinks)/new");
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
        {onDelete ? <button type="button" className="icon-btn" onClick={onDelete} aria-label={getString("edit_visit.delete.title")}><Icon name="trash" /></button> : null}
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
        <div className="vf-who-row">
          {attendeeIds.length ? <button type="button" className="plain" onClick={() => router.push("/searchUsers")} aria-label={t("Change who was there")}><AvatarGroup userIds={attendeeIds} size={30} max={5} /></button> : null}
          <button type="button" className="vf-add" onClick={() => router.push("/searchUsers")} aria-labelledby="vf-who-label"><Icon name="plus" /></button>
        </div>
        <span className="vf-label" id="vf-who-label">{getString("edit_visit.attendees.label")}</span>
      </div>

      <div className="vf-drinks">
        {drinks.length ? (
          <ul>
            {drinks.map((d) => (
              <li key={d.id}>
                <span className="vf-drink-text">
                  {d.date ? <><time>{format(new Date(d.date), "HH:mm")}</time><span className="mid" aria-hidden="true"> • </span></> : null}
                  <b>{d.drink?.name}</b><span className="mid" aria-hidden="true"> • </span><span className="nowrap">{ml(d.amount)}</span>
                </span>
                <span className="vf-tools">
                  <button type="button" className="vf-tool" aria-label={t("Edit %{name}", { name: d.drink?.name ?? "" })} onClick={() => openDrink(d.id)}><Icon name="pen" size={15} /></button>
                  <button type="button" className="vf-tool vf-tool--danger" aria-label={t("Remove %{name}", { name: d.drink?.name ?? "" })} onClick={() => removeDrink(d.id)}><Icon name="trash" size={15} /></button>
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <button type="button" className="vf-add-wide" onClick={() => openDrink()} aria-labelledby="vf-drinks-label"><Icon name="plus" /></button>
        <span className="vf-label" id="vf-drinks-label">{getString("edit_visit.drinks.label")}</span>
      </div>

      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <div className="vf-foot">
        <Button type="submit" block loading={busy}>{submitLabel}</Button>
        <button type="button" className="vf-cancel" onClick={onCancel}>{getString("edit_visit.cancel")}</button>
        <div className="vf-private">
          <Checkbox label={getString("home.actions.location.hide_button")} checked={isPrivate} onChange={setIsPrivate} />
          {isPrivate ? <p className="small">{getString("home.actions.location.hide_instructions")}</p> : null}
        </div>
      </div>
    </form>
  );
}
