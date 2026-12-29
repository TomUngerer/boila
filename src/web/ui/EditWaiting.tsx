import { useMyEdit, type EditKind } from "@/api/edits";
import Icon from "./Icon";
import { t } from "./i18n";

/** On a place or drink you suggested a change to: it's not live yet. Only you see it. */
export default function EditWaiting({ kind, num }: { kind: EditKind; num: number }) {
  const { data } = useMyEdit(kind, num);
  if (!data) return null;
  return <p className="edit-waiting"><Icon name="clock" size={14} /> {t("Your suggested change is waiting for review.")}</p>;
}
