import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSelectedUsersQuery } from "@/api/selected";
import { router } from "../router";
import AvatarGroup from "./AvatarGroup";
import Button from "./Button";
import { TextField } from "./Field";
import Icon from "./Icon";
import { useDraft } from "./draft";
import { t } from "./i18n";

const idsOf = (xs: any[] | undefined) => (xs ?? []).map((u: any) => (typeof u === "string" ? u : u?.user_id ?? u?.id)).filter(Boolean) as string[];

/** Name a group of friends to add them to a check-in in one go. */
export default function GroupForm({ draftKey, initial, submitLabel, busy, onSubmit, danger }: { draftKey: string; initial?: { title: string; friend_ids: string[] }; submitLabel: string; busy: boolean; onSubmit: (d: { title: string; friend_ids: string[] }) => void; danger?: ReactNode }) {
  const queryClient = useQueryClient();
  const [draft, set, clear] = useDraft(draftKey, () => ({ title: initial?.title ?? "", loaded: !!initial }));
  const { data: users } = useSelectedUsersQuery();
  const [error, setError] = useState("");
  useEffect(() => {
    if (initial && !draft.loaded) {
      set({ title: initial.title, loaded: true });
      queryClient.setQueryData(["selected", "users"], initial.friend_ids);
    }
  }, [initial]);
  const ids = idsOf(users as any[]);
  const submit = () => {
    if (!draft.title.trim()) return setError("Give the group a name.");
    if (!ids.length) return setError("Add at least one person.");
    clear();
    onSubmit({ title: draft.title.trim(), friend_ids: ids });
  };
  return (
    <form className="page stack" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <TextField label={t("Name")} value={draft.title} onChange={(e) => { set({ title: e.target.value }); setError(""); }} placeholder={t("Thursday crew")} autoComplete="off" required />
      <section className="field">
        <span className="field-label">{t("People")}</span>
        <div className="row">
          {ids.length ? <AvatarGroup userIds={ids} size={44} max={5} /> : null}
          <button type="button" className="slot" onClick={() => router.push("/searchUsers")}><Icon name="plus" /> {ids.length ? t("Change") : t("Add people")}</button>
        </div>
      </section>
      {error ? <p className="notice notice--error" role="alert">{error}</p> : null}
      <div className="flow-foot stack-sm">
        <Button type="submit" block loading={busy}>{submitLabel}</Button>
        <Button variant="text" block onClick={() => { clear(); router.back(); }}>{t("Cancel")}</Button>
      </div>
      {danger ? <div className="danger-zone">{danger}</div> : null}
    </form>
  );
}
